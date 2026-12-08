/** Original two-bone, weighted quad with two clips; no external model or license dependency. */
export function skinnedGlbFixture(unnamed = false): Uint8Array {
  const chunks: Uint8Array[] = [],
    views: { buffer: number; byteOffset: number; byteLength: number }[] = [];
  let length = 0;
  const add = (data: Float32Array | Uint16Array) => {
    const bytes = new Uint8Array(data.buffer),
      id = views.length;
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length });
    chunks.push(bytes);
    length += bytes.length;
    return id;
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  add(
    new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
  );
  add(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]));
  add(new Uint16Array([0, 1, 2, 0, 2, 3]));
  add(new Uint16Array([0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]));
  add(
    new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0]),
  );
  const inverse = [...identity];
  inverse[13] = -1;
  add(new Float32Array([...identity, ...inverse]));
  add(new Float32Array([0, 1]));
  add(new Float32Array([0, 1, 0, 2, 1, 0]));
  add(new Float32Array([0, 0, 0, 0, 2, 0]));
  const doc = {
    asset: { version: "2.0", generator: "K511 original skinned test fixture" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      { name: "Model", children: [1, 2] },
      { name: "Body", mesh: 0, skin: 0 },
      { name: "Root", children: [3] },
      { ...(unnamed ? {} : { name: "Tip" }), translation: [0, 1, 0] },
    ],
    skins: [{ joints: [2, 3], inverseBindMatrices: 5 }],
    buffers: [{ byteLength: length }],
    bufferViews: views,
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
      { bufferView: 2, componentType: 5123, count: 6, type: "SCALAR" },
      { bufferView: 3, componentType: 5123, count: 4, type: "VEC4" },
      { bufferView: 4, componentType: 5126, count: 4, type: "VEC4" },
      { bufferView: 5, componentType: 5126, count: 2, type: "MAT4" },
      {
        bufferView: 6,
        componentType: 5126,
        count: 2,
        type: "SCALAR",
        min: [0],
        max: [1],
      },
      { bufferView: 7, componentType: 5126, count: 2, type: "VEC3" },
      { bufferView: 8, componentType: 5126, count: 2, type: "VEC3" },
    ],
    meshes: [
      {
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, JOINTS_0: 3, WEIGHTS_0: 4 },
            indices: 2,
          },
        ],
      },
    ],
    animations: [
      {
        name: "bend",
        channels: [{ sampler: 0, target: { node: 3, path: "translation" } }],
        samplers: [{ input: 6, output: 7 }],
      },
      {
        name: "lift",
        channels: [{ sampler: 0, target: { node: 2, path: "translation" } }],
        samplers: [{ input: 6, output: 8 }],
      },
    ],
  };
  const encoded = new TextEncoder().encode(JSON.stringify(doc)),
    json = new Uint8Array(Math.ceil(encoded.length / 4) * 4).fill(32);
  json.set(encoded);
  const result = new Uint8Array(28 + json.length + length),
    view = new DataView(result.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, result.length, true);
  view.setUint32(12, json.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  result.set(json, 20);
  view.setUint32(20 + json.length, length, true);
  view.setUint32(24 + json.length, 0x004e4942, true);
  let offset = 28 + json.length;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
