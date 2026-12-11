// Writes low_poly_fox_run_jump.glb: the Sketchfab fox of the Object library
// (low_poly_fox_running_animation.glb) with a second clip, "Saltar", that
// loops in 1 s: crouch, take-off, top, landing and the crouch again. Its run
// clip is renamed "Correr". Nothing else of the model changes.
//
//   node scripts/generate-fox-jump.mjs [output folder]
//
// Without an argument it reads and writes the Object library folder (see
// scripts/objectLibrary.mjs). The fox faces −X and its bones pitch on Z: +Z
// turns a leg backward and the body nose-down. The angles are the bones'
// local Z rotation in degrees (XYZ Euler, as the editor shows them); the
// other two angles keep their rest value. `y` lifts the root (_rootJoint) in
// model units: the fox is about 15 units tall.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Euler, MathUtils, Quaternion } from "three";
import { objectLibraryFolder } from "./objectLibrary.mjs";

const SOURCE = "low_poly_fox_running_animation.glb";
const OUTPUT = "low_poly_fox_run_jump.glb";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const folder = process.argv[2] ?? objectLibraryFolder(root);
if (!folder) throw new Error("Object library folder not found");

const crouch = {
  Body_01: -3.2,
  Tail1_03: -20.3,
  Frontleg_L_017: -83,
  Frontleg_R_021: 80.6,
  Hindleg_L_07: -35.6,
  Hindleg_R_012: -211.6,
  y: 0,
};
/** Key poses at 0, 0.25, 0.5, 0.75 and 1 s. */
const keys = [
  [0, crouch],
  [
    0.25,
    {
      Body_01: -17.2,
      Tail1_03: -30.3,
      Frontleg_L_017: -135,
      Frontleg_R_021: 37.6,
      Hindleg_L_07: 21.4,
      Hindleg_R_012: -156.6,
      y: 5,
    },
  ],
  [
    0.5,
    {
      Body_01: -3.2,
      Tail1_03: -45.3,
      Frontleg_L_017: -123,
      Frontleg_R_021: 49.6,
      Hindleg_L_07: 9.4,
      Hindleg_R_012: -168.6,
      y: 7,
    },
  ],
  [
    0.75,
    {
      Body_01: 8.8,
      Tail1_03: -32.3,
      Frontleg_L_017: -105,
      Frontleg_R_021: 59.6,
      Hindleg_L_07: -5.6,
      Hindleg_R_012: -183.6,
      y: 4,
    },
  ],
  [1, crouch],
];
const FPS = 30;

// ── Read the GLB ────────────────────────────────────────────────────────────
const glb = readFileSync(join(folder, SOURCE));
const jsonLength = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
const binStart = 20 + jsonLength;
const binLength = glb.readUInt32LE(binStart);
let bin = glb.subarray(binStart + 8, binStart + 8 + binLength);
if (json.animations.length !== 1) throw new Error("expected one clip");
json.animations[0].name = "Correr";

const chunks = [];
let offset = bin.length;
/** Appends floats to the binary chunk as a new accessor; returns its index. */
function accessor(values, type, minMax = false) {
  const data = Buffer.from(new Float32Array(values).buffer);
  const pad = (4 - (offset % 4)) % 4;
  if (pad) chunks.push(Buffer.alloc(pad));
  offset += pad;
  json.bufferViews.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: data.length,
  });
  chunks.push(data);
  offset += data.length;
  const size = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
  const entry = {
    bufferView: json.bufferViews.length - 1,
    componentType: 5126,
    count: values.length / size,
    type,
  };
  if (minMax) {
    entry.min = [Math.min(...values)];
    entry.max = [Math.max(...values)];
  }
  json.accessors.push(entry);
  return json.accessors.length - 1;
}

// ── Sample the poses: eased between keys, 30 frames per second ──────────────
const smooth = (t) => t * t * (3 - 2 * t);
const times = [];
for (let frame = 0; frame <= FPS; frame++) times.push(frame / FPS);
function segment(time) {
  let i = 0;
  while (i < keys.length - 2 && time > keys[i + 1][0]) i++;
  const [t0, a] = keys[i];
  const [t1, b] = keys[i + 1];
  return { a, b, s: smooth((time - t0) / (t1 - t0)) };
}
const node = (name) => {
  const index = json.nodes.findIndex((n) => n.name === name);
  if (index < 0) throw new Error("no node " + name);
  return index;
};
const rotationAt = (rest, degrees) => {
  const euler = new Euler().setFromQuaternion(new Quaternion(...rest), "XYZ");
  euler.z = MathUtils.degToRad(degrees);
  return new Quaternion().setFromEuler(euler);
};

const animation = { name: "Saltar", samplers: [], channels: [] };
const input = accessor(times, "SCALAR", true);
for (const name of Object.keys(crouch).filter((k) => k !== "y")) {
  const index = node(name);
  const rest = json.nodes[index].rotation ?? [0, 0, 0, 1];
  const values = [];
  for (const time of times) {
    const { a, b, s } = segment(time);
    const q = rotationAt(rest, a[name]).slerp(rotationAt(rest, b[name]), s);
    values.push(q.x, q.y, q.z, q.w);
  }
  animation.samplers.push({
    input,
    output: accessor(values, "VEC4"),
    interpolation: "LINEAR",
  });
  animation.channels.push({
    sampler: animation.samplers.length - 1,
    target: { node: index, path: "rotation" },
  });
}
const rootIndex = node("_rootJoint");
const base = json.nodes[rootIndex].translation ?? [0, 0, 0];
const lift = [];
for (const time of times) {
  const { a, b, s } = segment(time);
  lift.push(base[0], base[1] + a.y + (b.y - a.y) * s, base[2]);
}
animation.samplers.push({
  input,
  output: accessor(lift, "VEC3"),
  interpolation: "LINEAR",
});
animation.channels.push({
  sampler: animation.samplers.length - 1,
  target: { node: rootIndex, path: "translation" },
});
json.animations.push(animation);

// ── Write the GLB ───────────────────────────────────────────────────────────
bin = Buffer.concat([bin, ...chunks]);
bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
json.buffers[0].byteLength = bin.length;
let text = Buffer.from(JSON.stringify(json), "utf8");
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + text.length + 8 + bin.length, 8);
const chunk = (length, type) => {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(length, 0);
  b.writeUInt32LE(type, 4);
  return b;
};
writeFileSync(
  join(folder, OUTPUT),
  Buffer.concat([
    header,
    chunk(text.length, 0x4e4f534a),
    text,
    chunk(bin.length, 0x004e4942),
    bin,
  ]),
);
console.log("wrote", join(folder, OUTPUT));
