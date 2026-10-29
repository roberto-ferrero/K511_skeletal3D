import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argument = process.argv[2] ?? process.env.TMOG_SOURCE_ROOT;
if (!argument) {
  throw new Error(
    "Run pnpm run setup <absolute TMOG checkout path> or set TMOG_SOURCE_ROOT.",
  );
}
const upstream = path.resolve(argument);
const targets = {
  timeline: path.join(upstream, "tmog-frontend-react/src/features/timeline"),
  "game-editor": path.join(
    upstream,
    "tmog-frontend-react/src/features/game-editor/components/TimelinePanel",
  ),
  "tmog-shared": path.join(upstream, "tmog-frontend-react/src/shared"),
  "ds-react": path.join(upstream, "tmog-frontend-ds/packages/react"),
  "ds-icons": path.join(upstream, "tmog-frontend-ds/packages/icons"),
  "ds-tokens": path.join(upstream, "tmog-frontend-ds/packages/tokens"),
  "ds-token-contract": path.join(
    upstream,
    "tmog-frontend-ds/packages/token-contract",
  ),
};
for (const [name, target] of Object.entries(targets)) {
  if (!existsSync(target))
    throw new Error("Missing upstream source: " + target);
  if (name.startsWith("ds-") && !existsSync(path.join(target, "dist/index.js")))
    throw new Error("Build the upstream DS package first: " + target);
}
mkdirSync(path.join(root, ".external"), { recursive: true });
for (const [name, target] of Object.entries(targets)) {
  const link = path.join(root, ".external", name);
  if (existsSync(link)) {
    if (
      !lstatSync(link).isSymbolicLink() ||
      realpathSync(link) !== realpathSync(target)
    )
      throw new Error("Refusing to replace an existing external path: " + link);
  } else {
    symlinkSync(
      target,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
  }
}
mkdirSync(path.join(root, ".local"), { recursive: true });
writeFileSync(
  path.join(root, ".local/upstream.json"),
  JSON.stringify(
    {
      tmogRoot: upstream,
      timelineDefinitionVersion: "0.4.0",
      dsVersion: JSON.parse(
        readFileSync(path.join(targets["ds-react"], "package.json"), "utf8"),
      ).version,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "Connected one upstream Timeline411 implementation and the TMOG Design System.",
);
console.log(
  "Links are local development inputs; setup never edits their source.",
);
