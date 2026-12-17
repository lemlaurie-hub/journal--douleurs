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
async function openMap(tab) {
  await tab.goto(base + "/#rhumatologie");
  await tab.click("#open-entry-dialog");
}
try {
  await openMap(page);
  for (const width of [320, 360, 390, 412, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const view of ["front", "back"]) {
      await page.click("#body-map-" + view);
      const issues = await page.evaluate(() => {
        const svg = document.querySelector(".body-figure-svg");
        const buttons = [...document.querySelectorAll("[data-body-region]")];
        const boxes = buttons.map(button => button.getBoundingClientRect());
        const errors = [];
        for (const [i, box] of boxes.entries()) {
          const x = box.x + box.width / 2, y = box.y + box.height / 2;
          const point = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());
          // La moitié gauche est aussi utilisée en miroir pour la droite.
          point.x = Math.min(point.x, 300 - point.x);
          if (!svg.querySelector("#demi-corps path").isPointInFill(point))
            errors.push(buttons[i].dataset.bodyRegion);
          if (boxes.slice(i+1).some(b =>
            Math.hypot(x-b.x-b.width/2,y-b.y-b.height/2) < (box.width+b.width)/2))
            errors.push("chevauchement " + buttons[i].dataset.bodyRegion);
        }
        return errors;
      });
      if (width === 390)
        await page.locator(".body-figure").screenshot({path: resolve(output, view+".png")});
      assert.deepEqual(issues, [], width + " " + view + " " + issues);
    }
  }
  console.log("OK géométrie des deux vues sur cinq écrans");
  await page.click("#body-map-front");
  await page.click('[data-body-region="arm-right"]');
  await page.click('[data-body-map-choice="Biceps droit"]');
  await idle();
  assert.equal(await page.evaluate(()=>document.activeElement.textContent), "Biceps droit");
  await page.click('#levels [data-level="2"]');
  await page.fill("#note", "Fictif A");
  const other = await context.newPage();
  await openMap(other);
  await other.click('[data-body-region="arm-right"]');
  await other.click('[data-body-map-choice="Biceps droit"]');
  await other.click('#levels [data-level="3"]');
  await other.fill("#note", "Fictif B");
  await Promise.all([page.click("#save-entry"), other.click("#save-entry")]);
  await idle();
  await other.locator('body[aria-busy="false"]').waitFor({state:"attached"});
  const data = await db();
  assert.equal(data.entries.length, 1);
  assert.equal(data.entries[0].mapView,"front");
  const aWon = data.entries[0].note === "Fictif A";
  const loser = aWon ? other : page;
  assert.equal(await loser.locator("#note").inputValue(), aWon ? "Fictif B" : "Fictif A");
  assert.equal(await loser.locator("#entry-dialog").isVisible(),true);
  assert.match(await loser.locator("#toast").textContent(), /autre fenêtre/);
  console.log("OK écritures simultanées, brouillon et sauvegarde préservés");
  await other.close();
  data.entries[0].occurredAt = "invalide";
  const raw = JSON.stringify(data);
  await page.evaluate(value=>localStorage.setItem("journalSante.v4",value),raw);
  await page.goto(base + "/index.html");
  await idle();
  const file = page.waitForEvent("download");
  await page.click("#export-backup");
  const download = await file;
  assert.match(download.suggestedFilename(), /secours-brut/);
  assert.equal(await readFile(await download.path(),"utf8"),raw);
  console.log("OK récupération intacte malgré une date illisible");
  await page.evaluate(async () => {
    const {createIndependentEntries} = await import("./src/episodes.js");
    const data = {catalog:[], entries:[], schemaVersion:1, settings:{}};
    for (const id of ["finish","stillPresent"]) {
      data.catalog.push({id,label:id,family:"digestif",kind:"symptome",config:{version:1,criteria:[id]}});
      createIndependentEntries(data,{itemIds:[id],occurredAt:new Date(Date.now()-60000).toISOString()});
    }
    const sample = data.entries[0];
    for (let i=0;i<2998;i++)
      data.entries.push({...sample,id:"ancien-"+i,occurredAt:new Date(Date.now()-86400000*(3+i/5)).toISOString(),localDate:undefined});
    localStorage.setItem("journalSante.v4",JSON.stringify(data));
  });
  await page.reload();
  await idle();
  assert.equal(await page.locator("#home-followup button").count(),2);
  for (const id of ["finish","stillPresent"]) {
    const row = page.locator("#home-followup article").filter({hasText:id});
    assert.equal(await row.locator("button").getAttribute("data-episode-command"),
      id === "finish" ? "finish" : "still");
  }
  await page.click('[data-open-module="digestif"]');
  await page.locator("#module-history").evaluate(el=>el.closest("details").open=true);
  const articles = page.locator("#module-history article");
  assert.equal(await articles.count(),50);
  await page.locator("#module-history > button").click();
  assert.equal(await articles.count(),100);
  assert.equal((await db()).entries.length,3000);
  console.log("OK actions configurées et affichage progressif sur 3 000 observations");
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
