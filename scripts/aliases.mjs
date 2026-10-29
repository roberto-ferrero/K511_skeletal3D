import path from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const external = (name) => path.join(root, ".external", name);
export const aliases = [
  {
    find: "@tmog/react/styles.css",
    replacement: external("ds-react") + "/dist/index.css",
  },
  {
    find: "@tmog/timeline411/core",
    replacement: path.join(root, "packages/timeline411/src/core.ts"),
  },
  {
    find: "@tmog/timeline411/view",
    replacement: path.join(root, "packages/timeline411/src/view.ts"),
  },
  {
    find: /^@timeline411-source\/(.*)$/,
    replacement: external("timeline") + "/$1",
  },
  {
    find: /^@features\/timeline\/(.*)$/,
    replacement: external("timeline") + "/$1",
  },
  { find: /^@shared\/(.*)$/, replacement: external("tmog-shared") + "/$1" },
  {
    find: /^@tmog\/react\/(.*)\.css$/,
    replacement: external("ds-react") + "/dist/$1.css",
  },
  { find: "@tmog/react", replacement: external("ds-react") + "/dist/index.js" },
  { find: "@tmog/icons", replacement: external("ds-icons") + "/dist/index.js" },
  {
    find: "@tmog/tokens",
    replacement: external("ds-tokens") + "/dist/index.js",
  },
  {
    find: "@tmog/token-contract",
    replacement: external("ds-token-contract") + "/dist/index.js",
  },
  {
    find: "@k511/core",
    replacement: path.join(root, "packages/editor3d-core/src/index.ts"),
  },
  {
    find: "@k511/ds",
    replacement: path.join(root, "packages/editor3d-ds/src/index.ts"),
  },
  {
    find: "@k511/three",
    replacement: path.join(root, "packages/editor3d-three/src/index.ts"),
  },
];
const manifest = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
);
export const dedupe = [
  ...Object.keys(manifest.dependencies),
  ...Object.keys(manifest.devDependencies),
];
export const sourceRoots = () => [
  root,
  JSON.parse(readFileSync(path.join(root, ".local/upstream.json"), "utf8"))
    .tmogRoot,
];
