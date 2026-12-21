// Builds views.html (every view, live) into one HTML file that needs no network, for the Pages app.
// usage: npm run page [-- <out.html>]
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { build } from "vite";

const out = resolve(process.argv[2] ?? "dist/page/views.html");
const { output } = await build({
  logLevel: "warn",
  build: {
    write: false, target: "safari15", assetsInlineLimit: Infinity, cssCodeSplit: false, chunkSizeWarningLimit: Infinity,
    rollupOptions: { input: "src/views/main.tsx", output: { format: "iife", inlineDynamicImports: true } },
  },
});
const js = output.filter((f) => f.type === "chunk");
const css = output.filter((f) => f.fileName.endsWith(".css"));
const rest = output.filter((f) => !js.includes(f) && !css.includes(f));
if (js.length !== 1 || css.length !== 1 || rest.length) throw new Error(`Not one file: ${output.map((f) => f.fileName).join(", ")}`);

// A closing tag or comment inside the code would end the inline script early.
const code = js[0].code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
const html = `<title>Peak: every view</title>\n<style>${css[0].source}</style>\n<div id="root"></div>\n<script>${code}</script>\n`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out} ${(html.length / 1e6).toFixed(1)} MB`);
