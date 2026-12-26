import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    target: "es2017",
    outDir: resolve(rootDir, "dist"),
    emptyOutDir: false,
    lib: {
      entry: resolve(rootDir, "src/plugin/main.ts"),
      name: "Practa11yPlugin",
      formats: ["iife"],
      fileName: () => "plugin.js",
    },
    minify: false,
  },
});
