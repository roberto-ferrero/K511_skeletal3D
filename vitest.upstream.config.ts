import { defineConfig } from "vitest/config";
import { aliases, dedupe, sourceRoots } from "./scripts/aliases.mjs";
export default defineConfig({
  server: { fs: { allow: sourceRoots() } },
  esbuild: {
    tsconfigRaw:
      '{"compilerOptions":{"target":"ES2022","useDefineForClassFields":true,"jsx":"react-jsx"}}',
  },
  resolve: { alias: aliases, dedupe, preserveSymlinks: false },
  test: {
    include: [
      "vendor/tmog/timeline/tests/*.test.ts",
      "vendor/tmog/game-editor/TimelineLevel.test.ts",
      "vendor/tmog/game-editor/TimelineSession.test.ts",
      "vendor/tmog/game-editor/TimelineEditing.test.ts",
      "vendor/tmog/game-editor/TimelinePersistence.test.ts",
    ],
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    maxWorkers: 2,
    server: { deps: { inline: [/vendor[\/]tmog/] } },
  },
});
