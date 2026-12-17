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
try {
  await page.clock.install({ time: new Date("2026-06-24T12:00:00+02:00") });
  await page.goto(base);
  await idle();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const {saveTransit, confirmNoPassage} = await import("./src/digestive.js");
    const data = {catalog:[],entries:[],settings:{},schemaVersion:1};
    const values = [4,0,3,null,4,[4,5],5,0,0,3,4,4,null,5,0,[3,6],4,0,4,null,3,4,[4,4]];
    values.forEach((value,i) => {
      const date = "2026-06-" + String(i+1).padStart(2,"0");
      if (value === 0) confirmNoPassage(data,date);
      function add(kind,type,hour) {
        saveTransit(data,{kind,occurredAt:date+"T"+hour+":15:00+02:00",
          bristol:{types:[type]},pain:0,conditionIds:[]});
      }
      if (value) [value].flat().forEach((t,j)=>add("passage",t,j?"15":"08"));
      if ([9,20].includes(i+1)) add("accident",7,"11");
    });
    localStorage.setItem("journalSante.v4",JSON.stringify(data));
  });
  await context.setOffline(true);
  await page.reload();
  await idle();
  await page.click('[data-open-module="digestif"]');
  await page.click("#transit-calendar summary");
  assert.equal(await page.locator("#app-version").isVisible(), true);
  const day = n => page.locator('[data-date="2026-06-'+n+'"]');
  const detail = page.locator("#cal-detail");
  await day(16).click();
  assert.equal(await day(16).locator("b").innerText(),"3·6");
  assert.equal(await day(25).isDisabled(),true);
  assert.equal(await detail.locator("article").count(),2);
  for (const width of [320,390,768]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    if (width===390) await page.locator("#digestive-panel").screenshot({path:resolve(output,"calendrier.png")});
  }
  await page.click("#cal-missing");
  assert.equal(await day(20).getAttribute("aria-pressed"),"true");
  await detail.getByText("Confirmer aucun passage").click();
  assert.equal(await page.inputValue("#transit-day"),"2026-06-20");
  await page.click('#transit-day-form button[type=submit]');
  await idle();
  assert.equal(await day(20).locator("b").innerText(),"Ø");
  assert.equal(await day(20).locator("i").count(),1);
  await detail.getByText("+ Ajouter un passage").click();
  await page.fill("#cal-time","09:20");
  await page.check('#transit-bristol input[value="4"]');
  await page.click('#transit-form button[type=submit]');
  await idle();
  assert.equal(await day(20).locator("b").innerText(),"4");
  assert.equal(await day(20).locator("i").count(),1);
  assert.equal((await db()).digestive.days.some(d=>d.date==="2026-06-20"),false);
  await detail.getByText("Modifier").first().click();
  assert.equal(await page.inputValue("#transit-at"),"2026-06-20T09:20");
  await page.check('#transit-bristol input[value="5"]');
  await page.check("#transit-mode-distinct");
  await page.click('#transit-form button[type=submit]');
  await idle();
  assert.equal(await day(20).locator("b").innerText(),"4+5");
  await page.click("#cal-prev");
  assert.equal(await page.locator("#cal-grid button").count(),31);
  await page.click("#cal-today");
  assert.equal(await day(24).getAttribute("aria-pressed"),"true");
  await page.reload();
  await idle();
  await page.click("#transit-calendar summary");
  assert.equal(await page.locator("#app-version").isVisible(), true);
  await day(20).click();
  assert.equal(await day(20).locator("b").innerText(),"4+5");
  page.once("dialog", dialog=>dialog.accept());
  await detail.getByText("Supprimer").first().click();
  await idle();
  assert.equal(await day(20).locator("b").innerText(),"?");
  assert.equal(await day(20).locator("i").count(),1);
  assert.deepEqual(errors,[]);
  console.log("OK calendrier, navigation, ajout, édition, suppression et persistance hors ligne");
} finally {
  await browser.close();
  server.close();
}
