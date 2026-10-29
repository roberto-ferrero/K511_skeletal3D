import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { aliases, dedupe, root, sourceRoots } from "./scripts/aliases.mjs";
export default defineConfig({
  esbuild: {
    tsconfigRaw:
      '{"compilerOptions":{"target":"ES2022","useDefineForClassFields":true,"jsx":"react-jsx"}}',
  },
  root: root + "/packages/editor3d-lab",
  plugins: [react(), tailwindcss()],
  resolve: { alias: aliases, dedupe, preserveSymlinks: false },
  server: { port: 5110, strictPort: true, fs: { allow: sourceRoots() } },
  build: { outDir: "dist", emptyOutDir: true },
});
