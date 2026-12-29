// Writes the finished words into the built pages, so they show before any script
// has run and can be read by search engines and résumé tools.
import { readFile, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { stamp } from "./drawn.js";

stamp();
const out = resolve("node_modules/.prerender");
await build({ configFile: false, logLevel: "error", publicDir: false, plugins: [react()], build: { ssr: "src/prerender.jsx", outDir: out, emptyOutDir: true } });
const { pages } = await import(pathToFileURL(`${out}/prerender.js`));
for (const [file, render] of Object.entries(pages)) {
  const path = resolve("dist", file);
  const html = await readFile(path, "utf8");
  const next = html.replace('<div id="root"></div>', () => `<div id="root">${render()}</div>`);
  if (next === html) throw new Error(`${file} has no empty #root to fill`);
  await writeFile(path, next);
}
await rm(out, { recursive: true, force: true });
console.log("Words written into", Object.keys(pages).join(" and "));
