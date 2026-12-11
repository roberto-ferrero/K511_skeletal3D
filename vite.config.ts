import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { aliases, dedupe, root, sourceRoots } from "./scripts/aliases.mjs";
import { objectLibrary } from "./scripts/objectLibrary.mjs";
export default defineConfig({
  esbuild: {
    tsconfigRaw:
      '{"compilerOptions":{"target":"ES2022","useDefineForClassFields":true,"jsx":"react-jsx"}}',
  },
  root: root + "/packages/editor3d-lab",
  plugins: [react(), tailwindcss(), objectLibrary(root)],
  resolve: { alias: aliases, dedupe, preserveSymlinks: false },
  server: { port: 5110, strictPort: true, fs: { allow: sourceRoots() } },
  // Relative URLs: the build works from any folder of a web server.
  base: "./",
  build: { outDir: "dist", emptyOutDir: true },
});
