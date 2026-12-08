import {
  DoubleSide,
  Group,
  Material,
  Mesh,
  type Object3D,
  type WebGLRenderer,
} from "three";
// NOTE: "three/addons/*" is an exports-map alias, and vite.config.ts aliases
// `three` to node_modules/three directly (to force a single instance), which
// bypasses package exports. Import the real path instead.
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Asset, Component } from "@shared/types/pageGraph";
import { getKtx2Loader } from "@shared/utils/ktx2Texture";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

import { scaleToFit } from "./meshUtils";

/** `components_assets` role that links a mesh component to its model asset. */
export const MESH_ASSET_ROLE = "mesh";

export function isCustomMeshMetadata(metadata: unknown): boolean {
  return (metadata as { type?: string } | undefined)?.type === "custom";
}

export function resolveMeshAssetId(
  component: Pick<Component, "components_assets"> | undefined,
): string | undefined {
  const link = component?.components_assets?.find(
    (l) => l.role === MESH_ASSET_ROLE,
  );
  return link?.node_id ?? link?.asset_id;
}

export function resolveMeshAsset(
  component: Pick<Component, "components_assets"> | undefined,
  assets: Asset[] | undefined,
): Asset | undefined {
  const assetId = resolveMeshAssetId(component);
  if (!assetId) {
    return undefined;
  }
  return assets?.find((asset) => asset.id === assetId);
}

export function resolveMeshUrl(
  component: Pick<Component, "components_assets"> | undefined,
  assets: Asset[] | undefined,
): string | undefined {
  const link = component?.components_assets?.find(
    (l) => l.role === MESH_ASSET_ROLE,
  );
  const payloadUrl = (link?.payload as { url?: string } | undefined)?.url;
  if (payloadUrl) return payloadUrl;
  return resolveMeshAsset(component, assets)?.file_url;
}

/**
 * Reports the transcoder's failures on their way past.
 *
 * three's GLTFLoader deliberately swallows a texture it cannot decode:
 * `loadTextureImage` catches and resolves to `null`, so the model still loads
 * and simply has no map. That is the right call for the renderer and the wrong
 * one for the user, who otherwise gets a silently untextured mesh. Observing
 * the KTX2 loader is the only place the real reason still exists.
 *
 * A prototype-delegating shim rather than a mutation: the loader underneath is
 * shared with the loose-texture path (one worker pool per renderer), and must
 * not take on this GLTF's error callback. GLTFLoader only ever reads
 * `isImageBitmapLoader` and calls `load` on it, both of which resolve through
 * the prototype chain.
 */
function reportingKtx2Loader(
  loader: KTX2Loader,
  onTextureError: (error: unknown) => void,
): KTX2Loader {
  const shim = Object.create(loader) as KTX2Loader;
  shim.load = (url, onLoad, onProgress, onError) =>
    loader.load(url, onLoad, onProgress, (error) => {
      onTextureError(error);
      onError?.(error);
    });
  return shim;
}

/**
 * Wires the shared transcoder into a GLTF loader someone else built — the
 * editor viewport lets react-three-fiber own its `GLTFLoader` instance, so it
 * cannot go through `createGltfLoader`.
 */
export function configureGltfKtx2(
  loader: GLTFLoader,
  renderer?: WebGLRenderer | null,
  onTextureError?: (error: unknown) => void,
): GLTFLoader {
  if (renderer) {
    const ktx2 = getKtx2Loader(renderer);
    loader.setKTX2Loader(
      onTextureError ? reportingKtx2Loader(ktx2, onTextureError) : ktx2,
    );
  }
  return loader;
}

/**
 * The single way to build a GLTF loader in this app.
 *
 * GLBs exported for the web usually carry their textures as KTX2 through
 * `KHR_texture_basisu`; without a KTX2Loader wired in, three either drops the
 * map or — when the file marks the extension required, which real exporters do
 * — refuses to parse the model at all. Passing the renderer reuses the very
 * same transcoder the loose-KTX2 path uses (#532), so a texture costs one
 * worker pool per renderer, not one per model.
 *
 * `renderer` is optional because some callers (the player's asset loader in
 * tests, panels that run before the canvas exists) have none; those still load
 * plain GLBs exactly as before. `onTextureError` fires for a Basis texture that
 * will not decode — a failure the model itself survives (#533).
 */
export function createGltfLoader(
  renderer?: WebGLRenderer | null,
  onTextureError?: (error: unknown) => void,
): GLTFLoader {
  return configureGltfKtx2(new GLTFLoader(), renderer, onTextureError);
}

function cloneMaterial(material: Material | Material[]): Material | Material[] {
  return Array.isArray(material)
    ? material.map((m) => m.clone())
    : material.clone();
}

/**
 * Turns a loaded GLTF scene into something the scene graph can own.
 *
 * Editor and player MUST share this: it clones (so two blocks can use one
 * cached model without fighting over materials), forces `DoubleSide` (authored
 * models are frequently single-sided and read as holes), and normalises the
 * model to one world unit via `scaleToFit`. If the player skipped the scaling,
 * the same graph would render at a wildly different size in Play than in the
 * viewport.
 */
export function prepareCustomMeshScene(source: Object3D): Group {
  const scene = source.clone(true) as Group;

  scene.traverse((child) => {
    if (child instanceof Mesh && child.material) {
      const cloned = cloneMaterial(child.material);
      if (Array.isArray(cloned)) {
        cloned.forEach((material) => {
          material.side = DoubleSide;
        });
      } else {
        cloned.side = DoubleSide;
      }
      child.material = cloned;
    }
  });

  scaleToFit(scene);
  return scene;
}

export function disposeModel(model: Object3D): void {
  model.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }
    child.geometry?.dispose();
    const { material } = child;
    if (Array.isArray(material)) {
      material.forEach((m) => m.dispose());
    } else {
      material?.dispose();
    }
  });
}
