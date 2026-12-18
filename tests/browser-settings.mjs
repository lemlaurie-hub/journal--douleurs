// Test d'intégration réel, exécuté séparément de npm test.
// PLAYWRIGHT_MODULE et CHROMIUM_PATH permettent d'utiliser un navigateur externe
// sans ajouter de dépendance à l'application distribuée.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = process.env.QA_OUTPUT || resolve(root, "../qa-audit-actions");
await mkdir(output, { recursive: true });
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = resolve(
      root,
      path === "/" ? "index.html" : `.${decodeURIComponent(path)}`,
    );
    if (!file.startsWith(`${root}/`)) throw new Error("Chemin extérieur");
    res.setHeader("Content-Type", types[extname(file)] || "text/plain");
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--no-zygote",
  ],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  locale: "fr-FR",
  timezoneId: "Europe/Paris",
  colorScheme: "light",
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
// Le verrou entre fenêtres rend la sauvegarde asynchrone.
const idle = () => page.locator('body[aria-busy="false"]').waitFor({ state: "attached" });
async function db() {
  await idle();
  return page.evaluate(() => JSON.parse(localStorage.getItem("journalSante.v4")));
}
page.setDefaultTimeout(5000);
const click = selector => page.locator(selector).click();
const title = () => page.locator("#settings-title").innerText();
const shot = name => page.screenshot({path:resolve(output,name+".png")});
const gear = () => click("#open-settings");
const close = () => click("#close-settings");
const home = () => click("[data-go-home]");
const enter = key => click('[data-open-module="' + key + '"]');
const search = query => page.fill("#settings-search",query);
try {
  await page.goto(base);
  await idle();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.setItem("journalSante.v4", JSON.stringify({
      schemaVersion:1, settings:{}, catalog:[
        { id:"arm", family:"rhumatologie", kind:"zone", label:"Biceps droit" },
        { id:"knee", family:"rhumatologie", kind:"zone", label:"Genou gauche (avant)" },
        { id:"misc", family:"rhumatologie", kind:"zone", label:"Autre zone fictive" },
        { id:"head", family:"neurologique", kind:"symptome", label:"Céphalée fictive" },
      ],
      entries:[{id:"old",itemIds:["arm"],levels:[2],occurredAt:"2025-01-03T11:00:00Z",note:"Fictif"}],
    }));
  });
  await context.setOffline(true);
  await page.reload();
  const before = await db();
  await gear();
  assert.equal(await title(),"Paramètres");
  await shot("general");
  for (const width of [320,390,768]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.locator("#settings-dialog").evaluate(el=>el.scrollWidth <= el.clientWidth));
  }
  await page.setViewportSize({width:390,height:844});
  await search("cephalee");
  assert.equal(await page.locator("[data-edit-catalog]").count(),1);
  await search("");
  await click('[data-section="digestif"]');
  await shot("digestif");
  await click("#settings-digestif summary");
  assert.equal(await page.locator("#settings-bristol img").count(),7);
  await click("#settings-digestif summary");
  await click("#transit-open-conditions");
  await page.fill("#transit-condition-label","Texte à conserver");
  page.once("dialog", dialog=>dialog.dismiss());
  await page.locator("#transit-condition-list button").first().click();
  assert.equal(await page.inputValue("#transit-condition-label"),"Texte à conserver");
  page.once("dialog", dialog=>dialog.accept());
  await page.keyboard.press("Escape");
  await search("biceps");
  assert.equal(await page.locator("[data-edit-catalog]").count(),0);
  await search("nausee");
  await click('[data-edit-catalog="preset:nausea"]');
  await page.fill("#catalog-label","Brouillon");
  page.once("dialog", dialog=>dialog.dismiss());
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("#catalog-dialog").isVisible());
  page.once("dialog", dialog=>dialog.accept());
  await page.keyboard.press("Escape");
  assert.equal(await page.inputValue("#settings-search"),"nausee");
  await close();
  assert.deepEqual(await db(),before);
  console.log("OK recherche globale et locale, lecture seule et abandon protégé");
  for (const [moduleId,label] of [["digestif","Digestif"],["symptomes-evenements","Symptômes et événements"],["rhumatologie","Rhumatologie"]]) {
    await enter(moduleId);
    await gear();
    assert.equal(await title(),label);
    await click("#settings-create");
    assert.equal(await page.inputValue("#catalog-family"),moduleId);
    await page.keyboard.press("Escape");
    await click("#settings-all");
    assert.equal(await title(),"Paramètres");
    await close();
    assert.equal(await page.evaluate(()=>location.hash),"#"+moduleId);
    await home();
    await gear();
    assert.equal(await title(),"Paramètres");
    await close();
  }
  assert.deepEqual(await db(),before);
  console.log("OK accès et création dans les trois rubriques, retour à l’accueil");
  await enter("rhumatologie");
  await gear();
  await shot("rhumato");
  // Sans modification, même une proposition jamais utilisée reste virtuelle.
  const raw = () => page.evaluate(() => localStorage.getItem("journalSante.v4"));
  const initial = await raw();
  await search("poignet gauche");
  await click('[data-edit-catalog="anatomy:Poignet gauche"]');
  assert.equal(await page.inputValue("#catalog-body-group"), "hand");
  assert.ok(await page.isChecked("#catalog-side-left"));
  assert.ok(!await page.isChecked("#catalog-side-right"));
  assert.ok(await page.isChecked("#catalog-surface-front"));
  assert.ok(await page.isChecked("#catalog-surface-back"));
  await click("#save-catalog-item");
  await idle();
  assert.equal(await raw(),initial);
  await search("biceps droit");
  const editArm = () => click('[data-edit-catalog="arm"]');
  await editArm();
  assert.equal(await page.inputValue("#catalog-body-group"),"arm");
  assert.ok(await page.isChecked("#catalog-side-right"));
  assert.ok(!await page.isChecked("#catalog-side-left"));
  assert.ok(await page.isChecked("#catalog-surface-front"));
  assert.ok(!await page.isChecked("#catalog-surface-back"));
  await shot("biceps");
  await click("#save-catalog-item");
  await idle();
  assert.equal(await raw(),initial);
  await editArm();
  await page.check("#catalog-surface-back");
  await page.uncheck("#catalog-surface-front");
  await click("#save-catalog-item");
  await idle();
  assert.deepEqual((await db()).catalog.find(i=>i.id==="arm").bodyMap.surfaces,["back"]);
  await editArm();
  assert.match(await page.innerText("#catalog-map-origin"),/personnalisé/);
  await click("#catalog-restore-map");
  assert.ok(await page.isChecked("#catalog-surface-front"));
  assert.ok(!await page.isChecked("#catalog-surface-back"));
  assert.deepEqual((await db()).catalog.find(i=>i.id==="arm").bodyMap.surfaces,["back"]);
  await click("#save-catalog-item");
  await idle();
  assert.equal((await db()).catalog.find(i=>i.id==="arm").bodyMap,undefined);
  assert.deepEqual((await db()).entries,before.entries);
  await search("");
  console.log("OK rattachement prédéfini, consultation sans écriture et retour à l’origine");
  await click("#settings-map summary");
  await click('#settings-map [data-body-region="arm-right"]');
  assert.ok(await page.locator('[data-edit-catalog="arm"]').isVisible());
  await click('[data-view-choice="back"]');
  assert.equal(await page.locator('[data-edit-catalog="arm"]').count(),0);
  assert.ok(await page.locator('[data-edit-catalog="anatomy:Triceps droit"]').isVisible());
  await click('[data-view-choice="front"]');
  await click("#settings-create");
  assert.equal(await page.inputValue("#catalog-body-group"),"arm");
  assert.ok(await page.isChecked("#catalog-side-right"));
  assert.ok(!await page.isChecked("#catalog-side-left"));
  await page.fill("#catalog-label","Zone fictive du bras");
  await click("#save-catalog-item");
  await idle();
  assert.equal((await db()).catalog.at(-1).bodyMap.regions[0],"arm-right");
  await click('[aria-label="Désactiver Biceps droit"]');
  await idle();
  assert.deepEqual((await db()).entries,before.entries);
  await close();
  await click("#open-entry-dialog");
  await click('#body-map [data-body-region="arm-right"]');
  assert.equal(await page.locator('[data-body-map-choice="Biceps droit"]').count(),0);
  await page.keyboard.press("Escape");
  await gear();
  await search("biceps");
  await click('[aria-label="Réactiver Biceps droit"]');
  await idle();
  assert.deepEqual((await db()).entries,before.entries);
  await close();
  await click("#open-entry-dialog");
  await click('#body-map [data-body-region="arm-right"]');
  assert.ok(await page.locator('[data-body-map-choice="Biceps droit"]').isVisible());
  await page.keyboard.press("Escape");
  console.log("OK carte, création ciblée, désactivation et réactivation sans perte");
  await home();
  await enter("digestif");
  await gear();
  await click('[aria-label="Désactiver Nausée"]');
  await idle();
  await close();
  await click("#transit-open-symptom");
  assert.doesNotMatch(await page.innerText("#episode-symptom"),/Nausée/);
  await page.keyboard.press("Escape");
  await gear();
  await search("nausee");
  await click('[aria-label="Réactiver Nausée"]');
  await idle();
  await search("");
  await click("#settings-all");
  await click('#settings-menu [data-section="backup"]');
  const pending = page.waitForEvent("download");
  await click("#settings-export");
  const file = await pending;
  assert.deepEqual(JSON.parse(await readFile(await file.path(),"utf8")).data,await db());
  assert.deepEqual(errors,[]);
  console.log("OK propositions digestives et sauvegarde hors ligne");
} finally {
  await browser.close();
  server.close();
}
