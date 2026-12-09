// Serves the "Object library" folder (sample GLB files kept outside git) at
// /object-library/ for the guided tutorials. The folder is looked up in order:
//   1. the K511_OBJECT_LIBRARY environment variable,
//   2. "Object library" two levels above the repository
//      (…/Tarea511_Skeletal3D/Object library next to _Repos),
//   3. packages/editor3d-lab/public/samples (also ignored by git).
// GET /object-library/ answers { folder, files } with the GLB names found.
import { existsSync, readdirSync, createReadStream, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

export function objectLibraryFolder(root) {
  const candidates = [
    process.env.K511_OBJECT_LIBRARY,
    resolve(root, "..", "..", "Object library"),
    resolve(root, "packages", "editor3d-lab", "public", "samples"),
  ].filter(Boolean);
  return candidates.find((folder) => existsSync(folder)) ?? null;
}

export function objectLibrary(root) {
  const serve = (server) => {
    server.middlewares.use("/object-library", (request, response, next) => {
      const folder = objectLibraryFolder(root);
      const name = decodeURIComponent(
        (request.url ?? "/").split("?")[0].replace(/^\/+/, ""),
      );
      if (!name) {
        const files = folder
          ? readdirSync(folder)
              .filter((f) => /\.glb$/i.test(f))
              .sort()
          : [];
        response.setHeader("Content-Type", "application/json");
        response.end(
          JSON.stringify({ folder: folder ? basename(folder) : null, files }),
        );
        return;
      }
      // Only plain file names inside the folder: no paths, no other types.
      if (!folder || name !== basename(name) || !/\.glb$/i.test(name))
        return next();
      const file = join(folder, name);
      if (!existsSync(file) || !statSync(file).isFile()) {
        response.statusCode = 404;
        response.end();
        return;
      }
      response.setHeader("Content-Type", "model/gltf-binary");
      createReadStream(file).pipe(response);
    });
  };
  return {
    name: "k511-object-library",
    configureServer: serve,
    configurePreviewServer: serve,
  };
}
