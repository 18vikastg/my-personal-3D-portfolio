import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { crawlers, head } from "./tools/head.js";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "pages-from-story",
      transformIndexHtml: (html, { path }) => html.replace("<!--head-->", () => head(path)),
      generateBundle() { for (const [fileName, source] of Object.entries(crawlers())) this.emitFile({ type: "asset", fileName, source }); },
    },
  ],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { main: "index.html", facts: "facts.html" } },
  },
});
