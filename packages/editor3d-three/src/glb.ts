import {
  BufferGeometry,
  LoadingManager,
  Material,
  Mesh,
  Object3D,
  Texture,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { z } from "zod";

export type ImportErrorCode =
  | "invalidGlb"
  | "externalResource"
  | "unsupportedFeature"
  | "textureFailure"
  | "emptyModel"
  | "resourceMissing"
  | "readFailure"
  | "busy";
export class GlbImportError extends Error {
  constructor(
    readonly code: ImportErrorCode,
    detail = "",
  ) {
    super(detail);
  }
}
const fail = (code: ImportErrorCode, detail = ""): never => {
  throw new GlbImportError(code, detail);
};
export const MAX_GLB_BYTES = 64 * 1024 * 1024;
const index = z.number().int().nonnegative();
const finite = z.number().finite();
const manifestSchema = z
  .object({
    asset: z
      .object({
        version: z.literal("2.0"),
        minVersion: z.literal("2.0").optional(),
      })
      .passthrough(),
    extensionsUsed: z.array(z.string()).default([]),
    extensionsRequired: z.array(z.string()).default([]),
    buffers: z
      .array(
        z
          .object({ uri: z.string().optional(), byteLength: index })
          .passthrough(),
      )
      .default([]),
    bufferViews: z
      .array(
        z
          .object({
            buffer: index,
            byteOffset: index.default(0),
            byteLength: index,
          })
          .passthrough(),
      )
      .default([]),
    images: z
      .array(
        z
          .object({
            uri: z.string().optional(),
            bufferView: index.optional(),
            mimeType: z.string().optional(),
          })
          .passthrough(),
      )
      .default([]),
    nodes: z
      .array(
        z
          .object({
            children: z.array(index).default([]),
            mesh: index.optional(),
            skin: index.optional(),
            matrix: z.array(finite).length(16).optional(),
            translation: z.array(finite).length(3).optional(),
            rotation: z.array(finite).length(4).optional(),
            scale: z.array(finite).length(3).optional(),
          })
          .passthrough(),
      )
      .default([]),
    meshes: z
      .array(
        z
          .object({
            primitives: z.array(
              z
                .object({
                  mode: index.optional(),
                  targets: z.array(z.unknown()).optional(),
                })
                .passthrough(),
            ),
          })
          .passthrough(),
      )
      .default([]),
    skins: z.array(z.unknown()).default([]),
    animations: z.array(z.unknown()).default([]),
    cameras: z.array(z.unknown()).default([]),
    scenes: z
      .array(z.object({ nodes: z.array(index).default([]) }).passthrough())
      .default([]),
    scene: index.optional(),
  })
  .passthrough();
// Verified against installed Three.js r175; decoder-dependent extensions are deliberately rejected.
const extensions = new Set([
  "KHR_materials_unlit",
  "KHR_materials_clearcoat",
  "KHR_materials_ior",
  "KHR_materials_transmission",
  "KHR_materials_volume",
  "KHR_materials_specular",
  "KHR_materials_sheen",
  "KHR_materials_iridescence",
  "KHR_materials_anisotropy",
  "KHR_materials_emissive_strength",
  "KHR_materials_dispersion",
  "KHR_texture_transform",
  "KHR_mesh_quantization",
]);
export type GlbWarning =
  | "animationsIgnored"
  | "camerasIgnored"
  | "extraScenesIgnored";

/** Fail before the loader can fetch sidecars or silently ignore unsupported extensions. */
export function inspectGlb(bytes: Uint8Array): GlbWarning[] {
  try {
    if (bytes.length < 20 || bytes.length > MAX_GLB_BYTES)
      fail("invalidGlb", "Expected a GLB v2 file of at most 64 MiB.");
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (
      view.getUint32(0, true) !== 0x46546c67 ||
      view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== bytes.length
    )
      fail("invalidGlb", "Invalid GLB header or length.");
    let json: unknown;
    let binaryLength = 0;
    let chunks = 0;
    for (let offset = 12; offset < bytes.length; chunks++) {
      if (offset + 8 > bytes.length) fail("invalidGlb", "Truncated chunk.");
      const length = view.getUint32(offset, true),
        type = view.getUint32(offset + 4, true);
      offset += 8;
      if (length % 4 || offset + length > bytes.length)
        fail("invalidGlb", "Invalid chunk length.");
      if (chunks === 0 && type === 0x4e4f534a)
        json = JSON.parse(
          new TextDecoder().decode(bytes.subarray(offset, offset + length)),
        );
      else if (chunks === 1 && type === 0x004e4942) binaryLength = length;
      else
        fail("invalidGlb", "Expected JSON followed by an optional BIN chunk.");
      offset += length;
    }
    const doc = manifestSchema.parse(json);
    for (const extension of [...doc.extensionsUsed, ...doc.extensionsRequired])
      if (!extensions.has(extension)) fail("unsupportedFeature", extension);
    if (doc.buffers.length > 1 || doc.buffers.some((b) => b.uri !== undefined))
      fail("externalResource", "Embed all buffers in the GLB BIN chunk.");
    if (doc.buffers.some((b) => b.byteLength > binaryLength))
      fail("invalidGlb", "Missing binary buffer data.");
    for (const bv of doc.bufferViews)
      if (
        !doc.buffers[bv.buffer] ||
        bv.byteOffset + bv.byteLength > doc.buffers[bv.buffer].byteLength
      )
        fail("invalidGlb", "Buffer view exceeds its buffer.");
    for (const image of doc.images) {
      if (image.uri !== undefined) {
        if (!/^data:image\/(png|jpeg);base64,/i.test(image.uri))
          fail(
            "externalResource",
            "Images must be embedded PNG/JPEG resources.",
          );
      } else if (
        image.bufferView === undefined ||
        !doc.bufferViews[image.bufferView]
      )
        fail("invalidGlb", "Image buffer view is missing.");
      else if (!["image/png", "image/jpeg"].includes(image.mimeType ?? ""))
        fail(
          "unsupportedFeature",
          image.mimeType ?? "Image MIME type is missing.",
        );
    }
    if (doc.skins.length || doc.nodes.some((n) => n.skin !== undefined))
      fail(
        "unsupportedFeature",
        "Skinned meshes. Export a static mesh for this phase.",
      );
    for (const mesh of doc.meshes)
      for (const primitive of mesh.primitives) {
        if (primitive.targets?.length)
          fail("unsupportedFeature", "Morph targets.");
        if (primitive.mode !== undefined && ![4, 5, 6].includes(primitive.mode))
          fail("unsupportedFeature", "Point or line geometry.");
      }
    const parents = new Set<number>(),
      visiting = new Set<number>(),
      done = new Set<number>();
    function visit(i: number, depth = 0) {
      if (!doc.nodes[i] || visiting.has(i) || depth > 128)
        fail("invalidGlb", "Invalid or cyclic node hierarchy.");
      if (done.has(i)) return;
      visiting.add(i);
      const node = doc.nodes[i];
      if (node.mesh !== undefined && !doc.meshes[node.mesh])
        fail("invalidGlb", "Missing mesh reference.");
      for (const child of node.children) {
        if (parents.has(child))
          fail("invalidGlb", "A node has multiple parents.");
        parents.add(child);
        visit(child, depth + 1);
      }
      visiting.delete(i);
      done.add(i);
    }
    for (let i = 0; i < doc.nodes.length; i++) visit(i);
    if (
      !doc.scenes.length ||
      (doc.scene !== undefined && !doc.scenes[doc.scene])
    )
      fail("invalidGlb", "Missing scene.");
    for (const scene of doc.scenes)
      for (const root of scene.nodes)
        if (!doc.nodes[root] || parents.has(root))
          fail("invalidGlb", "Invalid scene root.");
    return [
      ...(doc.animations.length ? ["animationsIgnored" as const] : []),
      ...(doc.cameras.length ? ["camerasIgnored" as const] : []),
      ...(doc.scenes.length > 1 ? ["extraScenesIgnored" as const] : []),
    ];
  } catch (error) {
    if (error instanceof GlbImportError) throw error;
    throw new GlbImportError(
      "invalidGlb",
      error instanceof Error
        ? error.message.slice(0, 400)
        : "Invalid manifest.",
    );
  }
}

/** Dispose each shared object once, including image bitmaps owned by the decoded model. */
export function disposeModels(
  roots: Object3D[],
  closeImages = true,
  extraTextures: Texture[] = [],
) {
  const geometries = new Set<BufferGeometry>(),
    materials = new Set<Material>(),
    textures = new Set<Texture>(extraTextures),
    images = new Set<{ close?: () => void }>();
  for (const root of roots)
    root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        materials.add(material);
        for (const value of Object.values(material))
          if (value instanceof Texture) textures.add(value);
      }
    });
  textures.forEach((texture) => {
    if (texture.image) images.add(texture.image);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  if (closeImages) images.forEach((image) => image.close?.());
}
export interface DecodedGlb {
  scene: Object3D;
  warnings: GlbWarning[];
  dispose(): void;
}
export async function decodeGlb(bytes: Uint8Array): Promise<DecodedGlb> {
  const warnings = inspectGlb(bytes);
  const urls = new Set<string>();
  let textureFailed = false;
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:")) {
      urls.add(url);
      return url;
    }
    if (url.startsWith("data:image/")) return url;
    return fail("externalResource", "Unexpected external resource.");
  });
  manager.onError = () => {
    textureFailed = true;
  };
  let roots: Object3D[] = [];
  let decodedTextures: Texture[] = [];
  try {
    const gltf = await new GLTFLoader(manager).parseAsync(
      bytes.slice().buffer,
      "",
    );
    roots = gltf.scenes;
    const textures = await gltf.parser.getDependencies("texture");
    decodedTextures = textures.filter(
      (texture): texture is Texture => texture instanceof Texture,
    );
    if (textureFailed || textures.some((texture) => !texture))
      fail("textureFailure", "An embedded texture could not be decoded.");
    let count = 0;
    gltf.scene.traverse((object) => {
      if (object instanceof Mesh) count++;
    });
    if (!count) fail("emptyModel");
    // Imported cameras never replace the editor camera.
    gltf.scene.traverse((object) => {
      if (object.type.endsWith("Camera")) object.visible = false;
    });
    let disposed = false;
    return {
      scene: gltf.scene,
      warnings,
      dispose() {
        if (!disposed) {
          disposed = true;
          disposeModels(roots, true, decodedTextures);
        }
      },
    };
  } catch (error) {
    disposeModels(roots, true, decodedTextures);
    if (error instanceof GlbImportError) throw error;
    throw new GlbImportError(
      textureFailed ? "textureFailure" : "invalidGlb",
      error instanceof Error
        ? error.message.slice(0, 400)
        : "GLB parsing failed.",
    );
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
