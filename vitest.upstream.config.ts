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
      ".external/timeline/tests/*.test.ts",
      ".external/game-editor/TimelineLevel.test.ts",
      ".external/game-editor/TimelineSession.test.ts",
      ".external/game-editor/TimelineEditing.test.ts",
      ".external/game-editor/TimelinePersistence.test.ts",
    ],
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    maxWorkers: 2,
    server: { deps: { inline: [/\.external/] } },
  },
});
