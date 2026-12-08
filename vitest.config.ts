import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { aliases, dedupe } from "./scripts/aliases.mjs";
export default defineConfig({
  esbuild: {
    tsconfigRaw:
      '{"compilerOptions":{"target":"ES2022","useDefineForClassFields":true,"jsx":"react-jsx"}}',
  },
  plugins: [react()],
  resolve: { alias: aliases, dedupe, preserveSymlinks: false },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    maxWorkers: 2,
    testTimeout: 15000,
  },
});
