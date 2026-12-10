// Generates lamp.glb: an original sample for rigid rigging in the editor. A
// desk lamp made of four separate pieces (base, lower_arm, upper_arm, head),
// each one a mesh of its own with its origin (pivot) at the joint it turns
// around, so every piece can follow one bone whole. No skeleton.
//
//   node scripts/generate-lamp.mjs [output.glb]
//
// Without an argument it writes lamp.glb into the Object library folder
// (see scripts/objectLibrary.mjs). Matching skeleton (y up, metres; the lamp
// looks towards +z):
//   base       origin (0, 0, 0)        pointing up
//   lower_arm  origin (0, 0.12, 0)     pointing up, 0.8 long
//   upper_arm  origin (0, 0.92, 0)     pointing +z, 0.7 long
//   head       origin (0, 0.92, 0.7)   pointing down
import { writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { objectLibraryFolder } from "./objectLibrary.mjs";
import { writeGlb } from "./generate-tree.mjs";

const DARK = [0.16, 0.18, 0.22],
  JOINT = [0.28, 0.3, 0.34],
  ARM = [0.95, 0.58, 0.14],
  SHADE = [0.82, 0.18, 0.16],
  SHADE_IN = [0.98, 0.85, 0.6],
  BULB = [1, 0.96, 0.72];

const sub = (a, b) => a.map((v, k) => v - b[k]);
const add = (a, b) => a.map((v, k) => v + b[k]);
const scale = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

/** A flat-shaded triangle soup: each face has its own vertices. */
function mesh() {
  const positions = [],
    normals = [],
    colors = [];
  const tri = (a, b, c, color) => {
    const n = normalize(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) {
      positions.push(...p);
      normals.push(...n);
      colors.push(...color, 1);
    }
  };
  /** Two perpendicular unit vectors across an axis. */
  const across = (axis) => {
    const helper = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = normalize(cross(axis, helper));
    return [u, cross(axis, u)];
  };
  const ring = (center, axis, radius, sides) => {
    const [u, v] = across(axis);
    return Array.from({ length: sides }, (_, s) => {
      const a = (s / sides) * Math.PI * 2;
      return add(
        center,
        add(scale(u, radius * Math.cos(a)), scale(v, radius * Math.sin(a))),
      );
    });
  };
  return {
    positions,
    normals,
    colors,
    /** A (truncated) cone from `from` to `to`, closed at both ends. */
    frustum(from, to, r0, r1, color, { sides = 16, inside } = {}) {
      const axis = normalize(sub(to, from));
      const a = ring(from, axis, r0, sides),
        b = ring(to, axis, r1, sides);
      for (let s = 0; s < sides; s++) {
        const n = (s + 1) % sides;
        tri(a[s], a[n], b[n], color);
        tri(a[s], b[n], b[s], color);
        if (inside) {
          tri(a[s], b[n], a[n], inside);
          tri(a[s], b[s], b[n], inside);
        }
      }
      if (r0 > 0 && !inside)
        for (let s = 0; s < sides; s++)
          tri(from, a[(s + 1) % sides], a[s], color);
      if (r1 > 0)
        for (let s = 0; s < sides; s++)
          tri(to, b[s], b[(s + 1) % sides], color);
    },
    /** A low-poly ball. */
    ball(center, radius, color, { stacks = 6, slices = 10 } = {}) {
      const point = (i, j) => {
        const phi = (i / stacks) * Math.PI,
          theta = (j / slices) * Math.PI * 2;
        return add(center, [
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(theta),
        ]);
      };
      for (let i = 0; i < stacks; i++)
        for (let j = 0; j < slices; j++) {
          const a = point(i, j),
            b = point(i, j + 1),
            c = point(i + 1, j + 1),
            d = point(i + 1, j);
          if (i > 0) tri(a, b, d, color);
          if (i < stacks - 1) tri(b, c, d, color);
        }
    },
  };
}

/** The four pieces: name, pivot and geometry around the pivot. */
function pieces() {
  const base = mesh();
  base.frustum([0, 0, 0], [0, 0.06, 0], 0.32, 0.3, DARK, { sides: 24 });
  base.frustum([0, 0.06, 0], [0, 0.1, 0], 0.08, 0.07, JOINT);
  base.ball([0, 0.12, 0], 0.07, JOINT);

  const lower = mesh();
  lower.frustum([0, 0.04, 0], [0, 0.76, 0], 0.035, 0.032, ARM, { sides: 10 });
  lower.ball([0, 0.8, 0], 0.06, JOINT);

  const upper = mesh();
  upper.frustum([0, 0, 0.04], [0, 0, 0.66], 0.032, 0.03, ARM, { sides: 10 });
  upper.ball([0, 0, 0.7], 0.05, JOINT);

  const head = mesh();
  head.frustum([0, 0, 0], [0, -0.07, 0], 0.03, 0.03, JOINT, { sides: 10 });
  head.frustum([0, -0.06, 0], [0, -0.3, 0], 0.07, 0.22, SHADE, {
    sides: 20,
    inside: SHADE_IN,
  });
  head.ball([0, -0.22, 0], 0.07, BULB);

  return [
    ["base", [0, 0, 0], base],
    ["lower_arm", [0, 0.12, 0], lower],
    ["upper_arm", [0, 0.92, 0], upper],
    ["head", [0, 0.92, 0.7], head],
  ];
}

export function buildLampGlb() {
  const chunks = [],
    views = [],
    accessors = [];
  let length = 0;
  const accessor = (typed, type, extra = {}) => {
    const size = { VEC3: 3, VEC4: 4 }[type];
    const bytes = new Uint8Array(typed.buffer);
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length });
    chunks.push(bytes);
    length += bytes.length;
    accessors.push({
      bufferView: views.length - 1,
      componentType: 5126,
      count: typed.length / size,
      type,
      ...extra,
    });
    return accessors.length - 1;
  };
  const list = pieces();
  const meshes = list.map(([name, , m]) => {
    const axis = (k) => m.positions.filter((_, i) => i % 3 === k);
    const POSITION = accessor(new Float32Array(m.positions), "VEC3", {
      min: [0, 1, 2].map((k) => Math.min(...axis(k))),
      max: [0, 1, 2].map((k) => Math.max(...axis(k))),
    });
    const NORMAL = accessor(new Float32Array(m.normals), "VEC3");
    const COLOR_0 = accessor(new Float32Array(m.colors), "VEC4");
    return {
      name,
      primitives: [{ attributes: { POSITION, NORMAL, COLOR_0 }, material: 0 }],
    };
  });
  const doc = {
    asset: {
      version: "2.0",
      generator: "K511 generate-lamp.mjs (original sample)",
    },
    scene: 0,
    scenes: [{ name: "Lamp", nodes: list.map((_, i) => i) }],
    // Flat pieces, each at its own pivot: no parent links, no skeleton.
    nodes: list.map(([name, pivot], i) => ({
      name,
      mesh: i,
      translation: pivot,
    })),
    materials: [
      {
        name: "Lamp",
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0.1,
          roughnessFactor: 0.6,
        },
      },
    ],
    meshes,
    buffers: [{ byteLength: length }],
    bufferViews: views,
    accessors,
  };
  return writeGlb(doc, chunks, length);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const folder = objectLibraryFolder(root);
  const target = process.argv[2] ?? (folder ? join(folder, "lamp.glb") : null);
  if (!target) {
    console.error("No Object library folder found: pass the output path.");
    process.exit(1);
  }
  const bytes = buildLampGlb();
  writeFileSync(target, bytes);
  console.log(`lamp.glb written: ${target} (${bytes.length} bytes)`);
}
