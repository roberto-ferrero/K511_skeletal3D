/** Small original fixture: two textured quads below a translated parent. No external assets. */
export function glbFixture(
  change: (manifest: Record<string, unknown>) => void = () => {},
  texture = false,
): Uint8Array {
  const positions = new Float32Array([
    -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
  ]);
  const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  const bin = new Uint8Array(140);
  bin.set(new Uint8Array(positions.buffer), 0);
  bin.set(new Uint8Array(normals.buffer), 48);
  bin.set(new Uint8Array(uvs.buffer), 96);
  bin.set(new Uint8Array(indices.buffer), 128);
  const manifest: Record<string, unknown> = {
    asset: { version: "2.0", generator: "K511 test fixture" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      { name: "Offset parent", translation: [1, 2, 3], children: [1, 2] },
      { name: "Part A", translation: [2, 0, 0], mesh: 0 },
      { name: "Part B", translation: [-2, 0, 0], mesh: 0 },
    ],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 48 },
      { buffer: 0, byteOffset: 48, byteLength: 48 },
      { buffer: 0, byteOffset: 96, byteLength: 32 },
      { buffer: 0, byteOffset: 128, byteLength: 12 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 4,
        type: "VEC3",
        min: [-0.5, -0.5, 0],
        max: [0.5, 0.5, 0],
      },
      { bufferView: 1, componentType: 5126, count: 4, type: "VEC3" },
      { bufferView: 2, componentType: 5126, count: 4, type: "VEC2" },
      { bufferView: 3, componentType: 5123, count: 6, type: "SCALAR" },
    ],
    meshes: [
      {
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 },
            indices: 3,
            material: 0,
          },
        ],
      },
    ],
    materials: [
      {
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorFactor: [0.8, 0.3, 0.1, 1],
          roughnessFactor: 0.4,
          metallicFactor: 0.2,
          ...(texture ? { baseColorTexture: { index: 0 } } : {}),
        },
      },
    ],
    ...(texture
      ? {
          images: [
            {
              uri: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAF0lEQVR4nGP4Lyf3/w4Dg0jK/////wMALccHi0pMkfoAAAAASUVORK5CYII=",
            },
          ],
          textures: [{ source: 0 }],
        }
      : {}),
  };
  change(manifest);
  const encoded = new TextEncoder().encode(JSON.stringify(manifest));
  const json = new Uint8Array(Math.ceil(encoded.length / 4) * 4).fill(32);
  json.set(encoded);
  const bytes = new Uint8Array(12 + 8 + json.length + 8 + bin.length),
    view = new DataView(bytes.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, bytes.length, true);
  view.setUint32(12, json.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.set(json, 20);
  view.setUint32(20 + json.length, bin.length, true);
  view.setUint32(24 + json.length, 0x004e4942, true);
  bytes.set(bin, 28 + json.length);
  return bytes;
}
