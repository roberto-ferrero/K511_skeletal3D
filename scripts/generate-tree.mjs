// Generates tree.glb: an original sample for skinning in the editor. One mesh
// with no skeleton: a trunk that continues into the top as a single tube,
// two branches growing out of it and three tufts of leaves. The tubes have
// many rings so they bend smoothly once bound as a skin.
//
//   node scripts/generate-tree.mjs [output.glb]
//
// Without an argument it writes tree.glb into the Object library folder
// (see scripts/objectLibrary.mjs). Suggested skeleton (y up, metres):
//   Trunk 0 → 1.0 · Trunk 2 1.0 → 1.7 · Top 1.7 → 2.5
//   Branch L from (0, 1.05, 0) to (0.75, 1.9, 0.1)
//   Branch R from (0, 1.35, 0) to (-0.65, 2.15, -0.15)
import { writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { objectLibraryFolder } from "./objectLibrary.mjs";

const SIDES = 12;
const BARK = [0.42, 0.27, 0.15],
  BARK_DARK = [0.3, 0.19, 0.1];
const LEAF = [0.25, 0.55, 0.2],
  LEAF_LIGHT = [0.42, 0.7, 0.26];

/** Deterministic pseudo-random in [0, 1). */
function random(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Quadratic Bézier and its tangent. */
function bezier(p0, p1, p2, t) {
  const u = 1 - t;
  return p0.map((_, k) => u * u * p0[k] + 2 * u * t * p1[k] + t * t * p2[k]);
}
function tangent(p0, p1, p2, t) {
  const u = 1 - t;
  const d = p0.map((_, k) => 2 * u * (p1[k] - p0[k]) + 2 * t * (p2[k] - p1[k]));
  const l = Math.hypot(...d) || 1;
  return d.map((v) => v / l);
}
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

export function buildTreeGlb() {
  const positions = [],
    colors = [],
    indices = [];
  const vertex = (p, c) => {
    positions.push(...p);
    colors.push(...c, 1);
    return positions.length / 3 - 1;
  };

  /** A tube along a curve, closed at the tip (and at the base if asked). */
  const tube = ({ from, control, to, r0, r1, rings, capBase, seed }) => {
    const ringIds = [];
    let side = [1, 0, 0];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings,
        center = bezier(from, control, to, t),
        axis = tangent(from, control, to, t);
      // A frame that turns with the curve without twisting.
      side = normalize(cross(cross(axis, side), axis));
      const front = cross(axis, side);
      const radius = r0 + (r1 - r0) * t;
      const ring = [];
      for (let s = 0; s < SIDES; s++) {
        const a = (s / SIDES) * Math.PI * 2;
        const bump = 1 + 0.08 * (random(seed + r * 31 + s) - 0.5);
        const p = center.map(
          (c, k) =>
            c +
            radius * bump * (Math.cos(a) * side[k] + Math.sin(a) * front[k]),
        );
        const shade = (s % 3 === 0 ? BARK_DARK : BARK).map(
          (v) => v * (0.9 + 0.2 * random(seed + r + s * 7)),
        );
        ring.push(vertex(p, shade));
      }
      ringIds.push(ring);
    }
    for (let r = 0; r < rings; r++)
      for (let s = 0; s < SIDES; s++) {
        const n = (s + 1) % SIDES,
          p = ringIds[r],
          q = ringIds[r + 1];
        indices.push(p[s], q[s], q[n], p[s], q[n], p[n]);
      }
    const tip = vertex(to, BARK_DARK),
      last = ringIds[rings];
    for (let s = 0; s < SIDES; s++)
      indices.push(last[s], tip, last[(s + 1) % SIDES]);
    if (capBase) {
      const base = vertex(from, BARK_DARK),
        first = ringIds[0];
      for (let s = 0; s < SIDES; s++)
        indices.push(first[(s + 1) % SIDES], base, first[s]);
    }
  };

  /** A lumpy ball of leaves. */
  const tuft = (center, radius, seed) => {
    const STACKS = 7,
      SLICES = 10;
    const top = vertex(
      [center[0], center[1] + radius * 0.85, center[2]],
      LEAF_LIGHT,
    );
    const rows = [];
    for (let i = 1; i < STACKS; i++) {
      const phi = (i / STACKS) * Math.PI,
        row = [];
      for (let j = 0; j < SLICES; j++) {
        const theta = (j / SLICES) * Math.PI * 2;
        const r = radius * (0.85 + 0.3 * random(seed + i * 13 + j));
        const p = [
          center[0] + r * Math.sin(phi) * Math.cos(theta),
          center[1] + r * 0.85 * Math.cos(phi),
          center[2] + r * Math.sin(phi) * Math.sin(theta),
        ];
        const light = Math.max(0, Math.cos(phi)) * 0.8 + 0.2 * random(seed + j);
        row.push(
          vertex(
            p,
            LEAF.map((v, k) => v + (LEAF_LIGHT[k] - v) * light),
          ),
        );
      }
      rows.push(row);
    }
    const bottom = vertex(
      [center[0], center[1] - radius * 0.75, center[2]],
      LEAF,
    );
    for (let j = 0; j < SLICES; j++) {
      const n = (j + 1) % SLICES;
      indices.push(top, rows[0][n], rows[0][j]);
      for (let i = 0; i < rows.length - 1; i++) {
        const p = rows[i],
          q = rows[i + 1];
        indices.push(p[j], p[n], q[n], p[j], q[n], q[j]);
      }
      const last = rows[rows.length - 1];
      indices.push(bottom, last[j], last[n]);
    }
  };

  // Trunk and top: one continuous tube from the ground to the crown.
  tube({
    from: [0, 0, 0],
    control: [0.04, 1.3, 0],
    to: [0.06, 2.5, 0.02],
    r0: 0.17,
    r1: 0.05,
    rings: 30,
    capBase: true,
    seed: 1,
  });
  // Branches grow out from inside the trunk.
  tube({
    from: [0.02, 1.05, 0],
    control: [0.35, 1.35, 0.05],
    to: [0.75, 1.9, 0.1],
    r0: 0.085,
    r1: 0.035,
    rings: 14,
    capBase: false,
    seed: 2,
  });
  tube({
    from: [-0.02, 1.35, 0],
    control: [-0.3, 1.65, -0.05],
    to: [-0.65, 2.15, -0.15],
    r0: 0.075,
    r1: 0.032,
    rings: 14,
    capBase: false,
    seed: 3,
  });
  tuft([0.06, 2.6, 0.02], 0.45, 10);
  tuft([0.8, 2.0, 0.1], 0.36, 20);
  tuft([-0.7, 2.25, -0.15], 0.33, 30);

  // Normals: area-weighted face normals.
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    const p = (k) => positions.slice(k * 3, k * 3 + 3);
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const n = cross(
      pb.map((v, k) => v - pa[k]),
      pc.map((v, k) => v - pa[k]),
    );
    for (const k of [a, b, c])
      for (let j = 0; j < 3; j++) normals[k * 3 + j] += n[j];
  }
  for (let k = 0; k < normals.length; k += 3) {
    const l = Math.hypot(normals[k], normals[k + 1], normals[k + 2]) || 1;
    normals[k] /= l;
    normals[k + 1] /= l;
    normals[k + 2] /= l;
  }

  // ── Binary layout ──
  const chunks = [],
    views = [],
    accessors = [];
  let length = 0;
  const accessor = (typed, componentType, type, extra = {}) => {
    const size = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
    const bytes = new Uint8Array(
      typed.buffer,
      typed.byteOffset,
      typed.byteLength,
    );
    const pad = (4 - (length % 4)) % 4;
    if (pad) {
      chunks.push(new Uint8Array(pad));
      length += pad;
    }
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length });
    chunks.push(bytes);
    length += bytes.length;
    accessors.push({
      bufferView: views.length - 1,
      componentType,
      count: typed.length / size,
      type,
      ...extra,
    });
    return accessors.length - 1;
  };
  const count = positions.length / 3;
  const axis = (k) => positions.filter((_, i) => i % 3 === k);
  const POSITION = accessor(new Float32Array(positions), 5126, "VEC3", {
    min: [0, 1, 2].map((k) => Math.min(...axis(k))),
    max: [0, 1, 2].map((k) => Math.max(...axis(k))),
  });
  const NORMAL = accessor(normals, 5126, "VEC3");
  const COLOR_0 = accessor(new Float32Array(colors), 5126, "VEC4");
  const INDICES = accessor(
    count > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
    count > 65535 ? 5125 : 5123,
    "SCALAR",
  );
  const doc = {
    asset: {
      version: "2.0",
      generator: "K511 generate-tree.mjs (original sample)",
    },
    scene: 0,
    scenes: [{ name: "Tree", nodes: [0] }],
    nodes: [{ name: "Tree", mesh: 0 }],
    materials: [
      {
        name: "Tree",
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0,
          roughnessFactor: 0.8,
        },
      },
    ],
    meshes: [
      {
        name: "Tree",
        primitives: [
          {
            attributes: { POSITION, NORMAL, COLOR_0 },
            indices: INDICES,
            material: 0,
          },
        ],
      },
    ],
    buffers: [{ byteLength: length }],
    bufferViews: views,
    accessors,
  };
  return writeGlb(doc, chunks, length);
}

/** Packs a glTF document and its binary chunks as a GLB file. */
export function writeGlb(doc, chunks, length) {
  const binLength = Math.ceil(length / 4) * 4;
  const encoded = new TextEncoder().encode(JSON.stringify(doc)),
    json = new Uint8Array(Math.ceil(encoded.length / 4) * 4).fill(32);
  json.set(encoded);
  const result = new Uint8Array(28 + json.length + binLength),
    out = new DataView(result.buffer);
  out.setUint32(0, 0x46546c67, true);
  out.setUint32(4, 2, true);
  out.setUint32(8, result.length, true);
  out.setUint32(12, json.length, true);
  out.setUint32(16, 0x4e4f534a, true);
  result.set(json, 20);
  out.setUint32(20 + json.length, binLength, true);
  out.setUint32(24 + json.length, 0x004e4942, true);
  let offset = 28 + json.length;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const folder = objectLibraryFolder(root);
  const target = process.argv[2] ?? (folder ? join(folder, "tree.glb") : null);
  if (!target) {
    console.error("No Object library folder found: pass the output path.");
    process.exit(1);
  }
  const bytes = buildTreeGlb();
  writeFileSync(target, bytes);
  console.log(`tree.glb written: ${target} (${bytes.length} bytes)`);
}
