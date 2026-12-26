// Paints every picture that stands in for the 3D world: a still of each stop for
// wide and for upright screens, the link preview and the home screen icon.
//   npm run stills
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { ROUTE } from "../src/ride/route.js";

const { chromium } = await import("playwright").catch(() => {
  console.error("This draws in a real browser. Get one first:\n  npm install --no-save playwright && npx playwright install chromium");
  process.exit(1);
});

const server = await createServer({ server: { port: 5199, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const site = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);

async function stills(name, width, height, detail = 0.68) {
  const page = await browser.newPage({ viewport: { width, height } });
  // the small ones go in the list of all stops, without room for words
  await page.goto(`${site}tools/shot.html?q=high${name === "small" ? "&lean=0" : ""}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  for (const [beat, id] of ROUTE.entries()) {
    const draw = () => page.evaluate(([b, d]) => { window.go(b, 0.05); return document.querySelector("canvas").toDataURL("image/webp", d); }, [beat, detail]);
    let data = await draw();
    if (await page.evaluate(() => window.loading)) { await page.waitForFunction(() => !window.loading); data = await draw(); }
    await writeFile(`public/stills/${id}-${name}.webp`, Buffer.from(data.split(",")[1], "base64"));
  }
  await page.close();
}

async function card() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${site}tools/card.html`);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await page.screenshot({ path: "public/og.jpg", type: "jpeg", quality: 86 });
  await page.close();
}

async function icon() {
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  // phones round the corners themselves
  await page.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${(await readFile("public/favicon.svg", "utf8")).replace(/ rx="14"/, "")}`);
  await page.screenshot({ path: "public/apple-touch-icon.png" });
  await page.close();
}

await mkdir("public/stills", { recursive: true });
await Promise.all([
  wanted("wide") && stills("wide", 1600, 900),
  wanted("tall") && stills("tall", 780, 1560),
  wanted("small") && stills("small", 480, 270, 0.6),
  wanted("card") && card(),
  wanted("icon") && icon(),
]);
await browser.close();
await server.close();
console.log("Painted into public/");
