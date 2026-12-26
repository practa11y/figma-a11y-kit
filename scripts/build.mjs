import { build } from "vite";
import { rename, access } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

await build({ configFile: resolve(root, "vite.plugin.config.ts") });
await build({ configFile: resolve(root, "vite.ui.config.ts") });

const generatedHtml = resolve(root, "dist/index.html");
const uiHtml = resolve(root, "dist/ui.html");

try {
  await access(generatedHtml);
  await rename(generatedHtml, uiHtml);
} catch {
  await access(uiHtml);
}

process.stdout.write("Built dist/plugin.js and dist/ui.html\n");
