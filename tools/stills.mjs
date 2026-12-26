// Paints a still of every stop: node tools/stills.mjs (needs `npm run dev` and Playwright, plus ImageMagick's convert)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
mkdirSync("public/stills", { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, width, height] of [["wide", 1600, 900], ["tall", 780, 1500]]) {
  const p = await b.newPage({ viewport: { width, height } });
  await p.goto("http://localhost:5173/tools/shot.html?q=high");
  await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  for (let i = 0; i <= 11; i++) {
    const d = await p.evaluate((x) => { window.go(x, 0.05); return document.querySelector("canvas").toDataURL("image/png"); }, i);
    const tmp = `/tmp/still-${name}.png`;
    writeFileSync(tmp, Buffer.from(d.split(",")[1], "base64"));
    execFileSync("convert", [tmp, "-quality", "66", "-define", "webp:method=6", `public/stills/${i}-${name}.webp`]);
    rmSync(tmp);
  }
  await p.close();
}
await b.close();
