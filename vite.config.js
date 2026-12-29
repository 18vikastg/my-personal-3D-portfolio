import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { drawn, stamp } from "./tools/drawn.js";
import { crawlers, head } from "./tools/head.js";

stamp();

export default defineConfig({
  plugins: [
    react(),
    {
      name: "pages-from-story",
      transformIndexHtml: (html, { path }) => html.replace("<!--head-->", () => head(path, drawn("og.jpg"))),
      generateBundle() { for (const [fileName, source] of Object.entries(crawlers())) this.emitFile({ type: "asset", fileName, source }); },
    },
  ],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 800,
    rollupOptions: { input: { main: "index.html", facts: "facts.html" } },
  },
});
