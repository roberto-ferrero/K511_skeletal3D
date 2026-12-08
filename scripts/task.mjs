import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { root } from "./aliases.mjs";

const task = process.argv[2];
function run(file, ...args) {
  const result = spawnSync(process.execPath, [path.join(root, file), ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const tsc = () => {
  run(
    "node_modules/typescript/bin/tsc",
    "--noEmit",
    "--project",
    "packages/editor3d-core/tsconfig.json",
  );
  run("node_modules/typescript/bin/tsc", "--noEmit");
};
if (
  ["dev", "build", "test", "typecheck", "upstream", "compatibility"].includes(
    task,
  ) &&
  !existsSync(path.join(root, "vendor/tmog/SOURCE.json"))
)
  throw new Error(
    "vendor/tmog is missing; restore it from git or run npm run setup <TMOG checkout path>",
  );
switch (task) {
  case "dev":
    run("node_modules/vite/bin/vite.js", "--host", "127.0.0.1");
    break;
  case "build":
    tsc();
    run("node_modules/vite/bin/vite.js", "build");
    break;
  case "typecheck":
    tsc();
    break;
  case "test":
    run("node_modules/vitest/vitest.mjs", "run");
    break;
  case "upstream":
    run(
      "node_modules/vitest/vitest.mjs",
      "run",
      "--config",
      "vitest.upstream.config.ts",
    );
    break;
  case "compatibility":
    run(
      "node_modules/vite/bin/vite.js",
      "build",
      "--config",
      "vite.compatibility.config.ts",
    );
    break;
  case "lint":
    run("scripts/check-boundaries.mjs");
    run("node_modules/eslint/bin/eslint.js", "packages", "tests");
    break;
  case "format":
  case "format-check":
    run(
      "node_modules/prettier/bin/prettier.cjs",
      task === "format" ? "--write" : "--check",
      ".",
    );
    break;
  default:
    throw new Error("Unknown task: " + task);
}
