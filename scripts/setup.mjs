// Refreshes vendor/tmog from a TMOG checkout.
//
// The lab no longer needs TMOG at run time: Timeline411, the built TMOG Design
// System and the TimelinePanel/shared modules used by the compatibility tests
// are kept in vendor/tmog. Run this only to bring in a newer version:
//
//   npm run setup <absolute TMOG checkout path>
//
// The TMOG Design System packages must be built (dist/index.js) first. The
// script replaces each vendored folder and records where it came from in
// vendor/tmog/SOURCE.json. It never edits the TMOG checkout.
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argument = process.argv[2] ?? process.env.TMOG_SOURCE_ROOT;
if (!argument) {
  throw new Error(
    "Run npm run setup <absolute TMOG checkout path> or set TMOG_SOURCE_ROOT.",
  );
}
const upstream = path.resolve(argument);
const sources = {
  timeline: "tmog-frontend-react/src/features/timeline",
  "game-editor":
    "tmog-frontend-react/src/features/game-editor/components/TimelinePanel",
  "tmog-shared": "tmog-frontend-react/src/shared",
};
const designSystem = {
  "ds-react": "tmog-frontend-ds/packages/react",
  "ds-icons": "tmog-frontend-ds/packages/icons",
  "ds-tokens": "tmog-frontend-ds/packages/tokens",
  "ds-token-contract": "tmog-frontend-ds/packages/token-contract",
};
for (const relative of [
  ...Object.values(sources),
  ...Object.values(designSystem),
]) {
  if (!existsSync(path.join(upstream, relative)))
    throw new Error("Missing upstream source: " + relative);
}
for (const relative of Object.values(designSystem))
  if (!existsSync(path.join(upstream, relative, "dist/index.js")))
    throw new Error("Build the upstream DS package first: " + relative);

const vendor = path.join(root, "vendor/tmog");
mkdirSync(vendor, { recursive: true });
const skip = (source) =>
  !source.split(path.sep).some((part) => part === "node_modules");
for (const [name, relative] of Object.entries(sources)) {
  const target = path.join(vendor, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(path.join(upstream, relative), target, {
    recursive: true,
    filter: skip,
  });
}
for (const [name, relative] of Object.entries(designSystem)) {
  const target = path.join(vendor, name);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync(
    path.join(upstream, relative, "package.json"),
    target + "/package.json",
  );
  cpSync(path.join(upstream, relative, "dist"), target + "/dist", {
    recursive: true,
  });
}
let commit = "unknown",
  dirty = false;
try {
  commit = execFileSync("git", ["-C", upstream, "rev-parse", "HEAD"])
    .toString()
    .trim();
  dirty =
    execFileSync("git", [
      "-C",
      upstream,
      "status",
      "--porcelain",
      "--",
      ...Object.values(sources),
    ])
      .toString()
      .trim().length > 0;
} catch {
  // Not a git checkout: the source stays unknown.
}
writeFileSync(
  path.join(vendor, "SOURCE.json"),
  JSON.stringify(
    {
      copiedAt: new Date().toISOString(),
      tmogCommit: commit,
      localChanges: dirty,
      timelineDefinitionVersion: "0.4.0",
      dsVersion: JSON.parse(
        readFileSync(path.join(vendor, "ds-react/package.json"), "utf8"),
      ).version,
      folders: { ...sources, ...designSystem },
    },
    null,
    2,
  ) + "\n",
);
console.log("vendor/tmog refreshed from " + upstream + " (" + commit + ").");
