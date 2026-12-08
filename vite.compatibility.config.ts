import { defineConfig } from "vite";
import { aliases, dedupe } from "./scripts/aliases.mjs";
export default defineConfig({
  esbuild: {
    tsconfigRaw:
      '{"compilerOptions":{"target":"ES2022","useDefineForClassFields":true,"jsx":"react-jsx"}}',
  },
  resolve: { alias: aliases, dedupe, preserveSymlinks: false },
  build: {
    outDir: ".local/compatibility",
    emptyOutDir: true,
    lib: {
      entry: {
        gameEditor: "vendor/tmog/game-editor/TimelineLevel.ts",
        timelineView: "packages/timeline411/src/view.ts",
      },
      formats: ["es"],
    },
  },
});
