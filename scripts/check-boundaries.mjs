import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { root } from "./aliases.mjs";
function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(path.join(directory, entry.name))
      : [path.join(directory, entry.name)],
  );
}
const failures = [];
const coreRoot = path.join(root, "packages/editor3d-core/src");
for (const file of walk(coreRoot)) {
  const ast = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  function check(specifier) {
    if (!specifier || !ts.isStringLiteral(specifier)) {
      failures.push(file + ": non-literal module dependency");
      return;
    }
    const name = specifier.text;
    const isInternal =
      name.startsWith(".") &&
      path.resolve(path.dirname(file), name).startsWith(coreRoot + path.sep);
    if (name !== "zod" && !isInternal) failures.push(file + ": " + name);
  }
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    )
      check(node.moduleSpecifier);
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require"))
    )
      check(node.arguments[0]);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  // Browser globals are checked by the core-only ES2022/no-DOM tsconfig.
}
if (failures.length) throw new Error(failures.join("\n"));
console.log("Domain boundaries verified: only internal modules and zod.");
