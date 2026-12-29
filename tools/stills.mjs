// Paints every picture that stands in for the 3D world: a still of each stop for
// wide and for upright screens, the link preview and the home screen icon.
//   npm run stills             all of them
//   npm run stills top card    only these stops, or only "wide", "tall", "small", "card" or "icon"
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { ROUTE } from "../src/ride/route.js";
import { START } from "../src/ui/loop.js";

const { chromium } = await import("playwright").catch(() => {
  console.error("This draws in a real browser. Get one first:\n  npm install --no-save playwright && npx playwright install chromium");
  process.exit(1);
});

const server = await createServer({ server: { port: 5199, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const site = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name) || (name in KINDS && only.some((id) => ROUTE.includes(id)));
const KINDS = { wide: [1600, 900], tall: [780, 1560], small: [480, 270, 0.6] };

async function stills(name, width, height, detail = 0.68) {
  const page = await browser.newPage({ viewport: { width, height } }), start = START[name];
  // the small ones go in the list of all stops, without room for words
  await page.goto(`${site}tools/shot.html?q=high${name === "small" ? "&lean=0" : ""}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  for (const [beat, id] of [...ROUTE.entries()].reverse()) {
    if (only.length && !only.includes(name) && !only.includes(id)) continue;
    // the first screen comes last, because it has a size of its own
    if (id === "top" && start) {
      const w = name === "wide" ? 1920 : 740;
      await page.setViewportSize({ width: w, height: Math.round((w * start.h) / start.w) });
      await page.evaluate(([m, up]) => { window.blank(m, up); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, [w / start.w, start.up]);
    }
    const draw = () => page.evaluate(([b, d]) => { window.go(b, 0.05); return document.querySelector("canvas").toDataURL("image/webp", d); }, [beat, detail]);
    let data = await draw();
    if (await page.evaluate(() => window.loading)) { await page.waitForFunction(() => !window.loading); data = await draw(); }
    await writeFile(`public/stills/${id}-${name}.webp`, Buffer.from(data.split(",")[1], "base64"));
  }
  await page.close();
}

/** The first screen itself, closer up and without the bars. */
async function card() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${site}?hold&q=high`);
  await page.waitForFunction(() => window.ride, null, { timeout: 120000 });
  // another height for the page makes it measure again where the bus has to be
  await page.addStyleTag({ content: ":root { --m: 195px; --road: 657px; } main { padding-bottom: 1px; } .bar, .route { display: none; } .scene canvas { opacity: 1; transition: none; }" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((ok) => setTimeout(ok, 300));
    Object.assign(window.ride.state, { still: true, snap: true });
    window.ride.frame(0.05);
  });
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
  ...Object.keys(KINDS).map((name) => wanted(name) && stills(name, ...KINDS[name])),
  wanted("card") && card(),
  wanted("icon") && icon(),
]);
await browser.close();
await server.close();
console.log("Painted into public/");
