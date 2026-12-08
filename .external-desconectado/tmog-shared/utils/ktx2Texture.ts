import {
  CompressedTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  type Texture,
  type WebGLRenderer,
} from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

export const KTX2_EXTENSION = ".ktx2";
export const KTX2_MIME_TYPE = "image/ktx2";

/**
 * Public path of the Basis transcoder (JS glue + WASM), shared by editor and
 * player. The files are not committed: the `basisTranscoder()` plugin in
 * vite.config.ts serves them in dev and emits them at build time straight from
 * the installed `three` package, so the transcoder can never drift from the
 * `KTX2Loader` that consumes it.
 */
export const KTX2_TRANSCODER_PATH = `${import.meta.env.BASE_URL}basis/`;

/** Drops `?query` and `#hash` so signed/CDN URLs still expose their extension. */
function pathnameOf(url: string): string {
  return url.split("#")[0].split("?")[0];
}

function filenameQueryParam(url: string): string {
  const queryStart = url.indexOf("?");
  if (queryStart < 0) {
    return "";
  }
  const query = url.slice(queryStart + 1).split("#")[0];
  return new URLSearchParams(query).get("filename") ?? "";
}

export function isKtx2Url(url: string | undefined | null): boolean {
  if (!url) {
    return false;
  }
  if (pathnameOf(url).toLowerCase().endsWith(KTX2_EXTENSION)) {
    return true;
  }
  // Signed `/assets/download?token=` URLs keep the extension in `filename`, not the path.
  return filenameQueryParam(url).toLowerCase().endsWith(KTX2_EXTENSION);
}

/**
 * MIME wins over extension: #531 types `.ktx2` uploads as `image/ktx2`, and a
 * stored asset can be served from a URL that carries no extension at all.
 */
export function isKtx2Asset(asset: {
  file_type?: string | null;
  file_name?: string | null;
  file_url?: string | null;
}): boolean {
  if (asset.file_type?.toLowerCase() === KTX2_MIME_TYPE) {
    return true;
  }
  return isKtx2Url(asset.file_name) || isKtx2Url(asset.file_url);
}

/**
 * Single definition of "a KTX2Loader ready to transcode", shared by the editor
 * (which lets R3F's `useLoader` own the instance) and the player (which owns
 * its own). `detectSupport` needs a live WebGL context, so it can only run once
 * the renderer exists.
 */
export function configureKtx2Loader(
  loader: KTX2Loader,
  renderer: WebGLRenderer,
): KTX2Loader {
  return loader.setTranscoderPath(KTX2_TRANSCODER_PATH).detectSupport(renderer);
}

/**
 * The three places a Basis failure can come from, all with fixed wording in the
 * pinned `three` build:
 *
 * - `THREE.KTX2Loader: …` — the transcoder rejected the payload;
 * - `…setKTX2Loader must be called before loading KTX2 textures` — a GLTF that
 *   requires `KHR_texture_basisu` reached a loader with no transcoder wired;
 * - `Missing KTX 2.0 identifier.` — ktx-parse refused the container itself.
 *
 * This only picks the message the user sees. If three ever reworded one of
 * these the failure would still surface, just with the generic "could not be
 * loaded" wording — never silently (#533).
 */
const KTX2_ERROR_MARKER = /KTX2Loader|KTX2 textures|KTX 2\.0/i;

export function isKtx2DecodeError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return KTX2_ERROR_MARKER.test(message);
}

const loaderCache = new WeakMap<WebGLRenderer, KTX2Loader>();

/**
 * One loader per renderer: `detectSupport` reads the GPU's compressed-texture
 * extensions, and each loader owns a worker pool that we do not want to rebuild
 * per texture.
 */
export function getKtx2Loader(renderer: WebGLRenderer): KTX2Loader {
  const cached = loaderCache.get(renderer);
  if (cached) {
    return cached;
  }

  const loader = configureKtx2Loader(new KTX2Loader(), renderer);
  loaderCache.set(renderer, loader);
  return loader;
}

export function disposeKtx2Loader(renderer: WebGLRenderer): void {
  const loader = loaderCache.get(renderer);
  if (!loader) {
    return;
  }
  loader.dispose();
  loaderCache.delete(renderer);
}

export function loadKtx2Texture(
  url: string,
  renderer: WebGLRenderer,
): Promise<Texture> {
  return getKtx2Loader(renderer).loadAsync(url);
}

/**
 * Applies the material's `textureFiltering` without corrupting compressed
 * textures: a `CompressedTexture` carries the mip chain baked into the file, so
 * asking three to generate mipmaps produces a WebGL error and an unusable
 * texture. Compressed textures only get the filter that is always valid.
 */
export function applyTextureFiltering(
  texture: Texture,
  filtering: string | undefined,
): void {
  const isCompressed = (texture as CompressedTexture).isCompressedTexture;

  if (filtering === "nearest") {
    texture.minFilter = NearestFilter;
    texture.magFilter = NearestFilter;
    if (!isCompressed) {
      texture.generateMipmaps = false;
    }
  } else if (!isCompressed) {
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = true;
  }

  texture.needsUpdate = true;
}
