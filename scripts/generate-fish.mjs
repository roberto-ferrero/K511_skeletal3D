// Generates fish.glb: an original sample of skinning for the Object library.
// One mesh (body, tail fin and dorsal fin) on a spine of six bones with smooth
// weights, so the body bends instead of moving in pieces; three animations
// (Nadar, Nadar rápido, Girar). No external model or licence.
//
//   node scripts/generate-fish.mjs [output.glb]
//
// Without an argument it writes fish.glb into the Object library folder
// (see scripts/objectLibrary.mjs).
import { writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { objectLibraryFolder } from "./objectLibrary.mjs";

/** Height of the fish's spine above the ground. */
const LIFT = 0.6;
/** Spine bones, head to tail, at these z (the fish looks towards +z). */
const BONES = [
  ["head", 0.6],
  ["spine1", 0.25],
  ["spine2", -0.1],
  ["spine3", -0.45],
  ["tail", -0.8],
  ["fin", -1.15],
];
const NOSE = 1.0,
  TAIL_BASE = -0.95,
  FIN_END = -1.55;

/** Body half width (x) and half height (y) along the body, t 0 nose → 1 tail. */
function profile(t) {
  const f =
    t < 0.3
      ? Math.sin(((t + 0.02) / 0.32) * (Math.PI / 2))
      : 1 - 0.78 * Math.pow((t - 0.3) / 0.7, 1.4);
  return { a: 0.15 * f, b: 0.3 * f };
}
const bodyHalfHeight = (z) => profile((NOSE - z) / (NOSE - TAIL_BASE)).b;

/** Smooth weights: each vertex follows its spine segment, blending at joints. */
function weights(z) {
  const zs = BONES.map(([, bz]) => bz);
  const blend = 0.18;
  const w = new Array(BONES.length).fill(0);
  if (z >= zs[0]) {
    w[0] = 1;
  } else {
    let i = zs.findIndex(
      (bz, k) => k < zs.length - 1 && z < bz && z >= zs[k + 1],
    );
    if (i < 0) i = zs.length - 1;
    w[i] = 1;
    // Near the joint at bone i, share with its parent.
    if (i > 0) {
      const d = (zs[i] - z) / blend;
      if (d < 1) {
        const s = 0.5 + 0.5 * d;
        w[i] = s;
        w[i - 1] = 1 - s;
      }
    }
    // Near the next joint, start following the child.
    if (i < zs.length - 1) {
      const d = (z - zs[i + 1]) / blend;
      if (d < 1) {
        const s = 0.5 - 0.5 * d;
        w[i + 1] += s * w[i];
        w[i] -= s * w[i];
      }
    }
  }
  // The four largest weights, normalized.
  const top = w
    .map((value, index) => ({ value, index }))
    .sort((p, q) => q.value - p.value)
    .slice(0, 4);
  const sum = top.reduce((s, p) => s + p.value, 0) || 1;
  return {
    joints: top.map((p) => p.index),
    weights: top.map((p) => p.value / sum),
  };
}

/** Orange back, pale belly, dark eyes. */
function color(x, y, z) {
  const up = (y - LIFT) / Math.max(1e-6, bodyHalfHeight(z) || 0.3);
  const eye =
    Math.abs(z - 0.78) < 0.05 &&
    Math.abs(y - LIFT - 0.07) < 0.05 &&
    Math.abs(x) > 0.05;
  if (eye) return [0.05, 0.05, 0.08];
  const belly = Math.min(1, Math.max(0, (0.1 - up) / 0.9));
  const orange = [1.0, 0.45, 0.08],
    pale = [1.0, 0.88, 0.7];
  return orange.map((c, i) => c * (1 - belly) + pale[i] * belly);
}

/**
 * With `skinned` false the result is the same mesh alone (fish-mesh.glb): no
 * bones, weights or animations, to practise skinning it in the editor.
 */
export function buildFishGlb({ skinned = true } = {}) {
  const positions = [],
    colors = [],
    joints = [],
    weightValues = [],
    indices = [];
  const vertex = (x, y, z) => {
    positions.push(x, y, z);
    colors.push(...color(x, y, z), 1);
    const skin = weights(z);
    while (skin.joints.length < 4) {
      skin.joints.push(0);
      skin.weights.push(0);
    }
    joints.push(...skin.joints);
    weightValues.push(...skin.weights);
    return positions.length / 3 - 1;
  };

  // Body: rings of an ellipse, closed at both ends.
  const RINGS = 40,
    SIDES = 20;
  const nose = vertex(0, LIFT, NOSE);
  const rings = [];
  for (let r = 1; r <= RINGS; r++) {
    const t = r / RINGS,
      z = NOSE - t * (NOSE - TAIL_BASE),
      { a, b } = profile(t);
    const ring = [];
    for (let s = 0; s < SIDES; s++) {
      const angle = (s / SIDES) * Math.PI * 2;
      ring.push(vertex(a * Math.cos(angle), LIFT + b * Math.sin(angle), z));
    }
    rings.push(ring);
  }
  const tail = vertex(0, LIFT, TAIL_BASE - 0.01);
  for (let s = 0; s < SIDES; s++) {
    const n = (s + 1) % SIDES;
    indices.push(nose, rings[0][n], rings[0][s]);
    for (let r = 0; r < RINGS - 1; r++) {
      const p = rings[r],
        q = rings[r + 1];
      indices.push(p[s], p[n], q[n], p[s], q[n], q[s]);
    }
    const last = rings[RINGS - 1];
    indices.push(tail, last[s], last[n]);
  }

  // Tail fin: a flat forked sheet (top, middle and bottom lines) behind the body.
  const FIN_ROWS = 8;
  const fin = [];
  for (let r = 0; r <= FIN_ROWS; r++) {
    const u = r / FIN_ROWS,
      z = TAIL_BASE + 0.02 - u * (TAIL_BASE + 0.02 - FIN_END),
      spread = 0.07 + 0.42 * Math.pow(u, 0.9),
      notch = 0.32 * Math.max(0, (u - 0.55) / 0.45);
    fin.push([
      vertex(0, LIFT + spread, z),
      vertex(0, LIFT, z + notch),
      vertex(0, LIFT - spread, z),
    ]);
  }
  for (let r = 0; r < FIN_ROWS; r++) {
    const [t0, m0, b0] = fin[r],
      [t1, m1, b1] = fin[r + 1];
    indices.push(t0, t1, m1, t0, m1, m0, m0, m1, b1, m0, b1, b0);
  }

  // Dorsal fin on the back.
  const DORSAL = [0.2, 0.05, -0.1, -0.25, -0.38];
  const dorsalHeight = [0, 0.2, 0.16, 0.09, 0];
  const dorsal = DORSAL.map((z, i) => {
    const top = LIFT + bodyHalfHeight(z);
    return [
      vertex(0, top - 0.02, z),
      vertex(0, top + dorsalHeight[i], z - 0.06 * i),
    ];
  });
  for (let i = 0; i < dorsal.length - 1; i++) {
    const [b0, t0] = dorsal[i],
      [b1, t1] = dorsal[i + 1];
    indices.push(b0, t0, t1, b0, t1, b1);
  }

  // Normals: area-weighted face normals (fins are drawn double-sided).
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    const p = (k) => positions.slice(k * 3, k * 3 + 3);
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const u = pb.map((v, k) => v - pa[k]),
      v = pc.map((w, k) => w - pa[k]);
    const n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    for (const k of [a, b, c])
      for (let j = 0; j < 3; j++) normals[k * 3 + j] += n[j];
  }
  for (let k = 0; k < normals.length; k += 3) {
    const l = Math.hypot(normals[k], normals[k + 1], normals[k + 2]) || 1;
    normals[k] /= l;
    normals[k + 1] /= l;
    normals[k + 2] /= l;
    if (!Number.isFinite(normals[k])) normals.set([0, 1, 0], k);
  }

  // Animations: local rotations about Y (side to side), sampled linearly.
  const quaternionY = (angle) => [
    0,
    Math.sin(angle / 2),
    0,
    Math.cos(angle / 2),
  ];
  const clips = [
    {
      name: "Nadar",
      duration: 1.2,
      angle: (bone, time, duration) =>
        [0.06, 0.16, 0.24, 0.32, 0.4, 0.48][bone] *
        Math.sin((2 * Math.PI * time) / duration - 0.9 * bone),
    },
    {
      name: "Nadar rápido",
      duration: 0.5,
      angle: (bone, time, duration) =>
        [0.08, 0.18, 0.28, 0.36, 0.46, 0.55][bone] *
        Math.sin((2 * Math.PI * time) / duration - 0.9 * bone),
    },
    {
      name: "Girar",
      duration: 1.6,
      // Curls into a C and whips the tail back out.
      angle: (bone, time, duration) => {
        const u = time / duration;
        const curl = Math.sin(Math.PI * Math.min(1, u / 0.6));
        const whip = u > 0.6 ? Math.sin(Math.PI * ((u - 0.6) / 0.4)) : 0;
        return (
          [0.3, 0.42, 0.48, 0.45, 0.38, 0.3][bone] * curl -
          [0, 0.1, 0.2, 0.32, 0.45, 0.55][bone] * whip
        );
      },
    },
  ];

  // ── Binary layout ──
  const chunks = [],
    views = [],
    accessors = [];
  let length = 0;
  const view = (typed) => {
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
    return views.length - 1;
  };
  const accessor = (typed, componentType, type, extra = {}) => {
    const size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    accessors.push({
      bufferView: view(typed),
      componentType,
      count: typed.length / size,
      type,
      ...extra,
    });
    return accessors.length - 1;
  };
  const count = positions.length / 3;
  const min = [0, 1, 2].map((k) =>
    Math.min(...positions.filter((_, i) => i % 3 === k)),
  );
  const max = [0, 1, 2].map((k) =>
    Math.max(...positions.filter((_, i) => i % 3 === k)),
  );
  const POSITION = accessor(new Float32Array(positions), 5126, "VEC3", {
    min,
    max,
  });
  const NORMAL = accessor(normals, 5126, "VEC3");
  const COLOR_0 = accessor(new Float32Array(colors), 5126, "VEC4");
  const JOINTS_0 = accessor(new Uint16Array(joints), 5123, "VEC4");
  const WEIGHTS_0 = accessor(new Float32Array(weightValues), 5126, "VEC4");
  const INDICES = accessor(
    count > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
    count > 65535 ? 5125 : 5123,
    "SCALAR",
  );
  const inverse = BONES.flatMap(([, z]) => [
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    -LIFT,
    -z,
    1,
  ]);
  const IBM = accessor(new Float32Array(inverse), 5126, "MAT4");

  const FIRST_BONE_NODE = 2;
  const animations = !skinned
    ? []
    : clips.map((clip) => {
        const steps = Math.round(clip.duration * 30);
        const times = Array.from(
          { length: steps + 1 },
          (_, k) => (k / steps) * clip.duration,
        );
        const input = accessor(new Float32Array(times), 5126, "SCALAR", {
          min: [0],
          max: [clip.duration],
        });
        const samplers = BONES.map((_, bone) => ({
          input,
          output: accessor(
            new Float32Array(
              times.flatMap((time) =>
                quaternionY(clip.angle(bone, time, clip.duration)),
              ),
            ),
            5126,
            "VEC4",
          ),
          interpolation: "LINEAR",
        }));
        return {
          name: clip.name,
          samplers,
          channels: BONES.map((_, bone) => ({
            sampler: bone,
            target: { node: FIRST_BONE_NODE + bone, path: "rotation" },
          })),
        };
      });

  const nodes = !skinned
    ? [{ name: "Fish", mesh: 0 }]
    : [
        { name: "Fish", children: [1, FIRST_BONE_NODE] },
        { name: "FishBody", mesh: 0, skin: 0 },
        ...BONES.map(([name, z], i) => ({
          name,
          translation: i === 0 ? [0, LIFT, z] : [0, 0, z - BONES[i - 1][1]],
          ...(i < BONES.length - 1
            ? { children: [FIRST_BONE_NODE + i + 1] }
            : {}),
        })),
      ];
  const doc = {
    asset: {
      version: "2.0",
      generator: "K511 generate-fish.mjs (original sample)",
    },
    scene: 0,
    scenes: [{ name: "Fish", nodes: [0] }],
    nodes,
    skins: !skinned
      ? undefined
      : [
          {
            name: "FishSkin",
            joints: BONES.map((_, i) => FIRST_BONE_NODE + i),
            inverseBindMatrices: IBM,
            skeleton: FIRST_BONE_NODE,
          },
        ],
    materials: [
      {
        name: "FishSkin",
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0,
          roughnessFactor: 0.55,
        },
      },
    ],
    meshes: [
      {
        name: "FishBody",
        primitives: [
          {
            attributes: skinned
              ? { POSITION, NORMAL, COLOR_0, JOINTS_0, WEIGHTS_0 }
              : { POSITION, NORMAL, COLOR_0 },
            indices: INDICES,
            material: 0,
          },
        ],
      },
    ],
    animations: skinned ? animations : undefined,
    buffers: [{ byteLength: length }],
    bufferViews: views,
    accessors,
  };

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
  const target =
    process.argv[2] ??
    (objectLibraryFolder(root)
      ? join(objectLibraryFolder(root), "fish.glb")
      : null);
  if (!target) {
    console.error("No Object library folder found: pass the output path.");
    process.exit(1);
  }
  const bytes = buildFishGlb();
  writeFileSync(target, bytes);
  console.log(`fish.glb written: ${target} (${bytes.length} bytes)`);
  // The same fish without skeleton, to skin it in the editor.
  const plain = join(dirname(target), "fish-mesh.glb"),
    meshBytes = buildFishGlb({ skinned: false });
  writeFileSync(plain, meshBytes);
  console.log(`fish-mesh.glb written: ${plain} (${meshBytes.length} bytes)`);
}
