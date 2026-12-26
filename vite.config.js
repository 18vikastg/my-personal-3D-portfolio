import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { head } from "./tools/head.js";

export default defineConfig({
  plugins: [
    react(),
    { name: "head-from-story", transformIndexHtml: (html, { path }) => html.replace("<!--head-->", () => head(path)) },
  ],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { main: "index.html", facts: "facts.html" } },
  },
});
