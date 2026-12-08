import { describe, expect, it } from "vitest";
import { Group, Matrix4, Quaternion, Vector3 } from "three";
import { createTimeline } from "@features/timeline/core/timeline";
import type { Block } from "@shared/types/pageGraph";

import { bindBlockTransform } from "./blockTransformBinding";

function fixture() {
  const matrix = new Matrix4().compose(
    new Vector3(10, 20, 30),
    new Quaternion(),
    new Vector3(1, 1, 1),
  );
  const block: Extract<Block, { type: "object3d" }> = {
    type: "object3d",
    client_id: "block-coin",
    name: "Coin",
    metadata: { matrix: matrix.toArray() },
  };
  const target = new Group();
  target.matrixAutoUpdate = false;
  target.matrix.copy(matrix);
  const parent = new Group();
  parent.position.set(100, 0, 0);
  parent.add(target);
  const timeline = createTimeline({ id: "project" });
  return { block, target, timeline };
}

describe("block transform binding feasibility", () => {
  it("evaluates local position/rotation/scale without changing the saved block", () => {
    const { block, target, timeline } = fixture();
    const saved = structuredClone(block);
    const binding = bindBlockTransform(timeline, "level", block, target);
    const { object } = binding;
    timeline.editor.transaction((tx) => {
      tx.sequence(object.props.position.x);
      tx.sequence(object.props.rotation.z);
      tx.sequence(object.props.scale.x);
    });
    timeline.composition("level").sequence.position = 2;
    timeline.editor.transaction((tx) => {
      tx.set(object.props.position.x, 30);
      tx.set(object.props.rotation.z, 180);
      tx.set(object.props.scale.x, 3);
    });
    timeline.composition("level").sequence.position = 1;
    expect(target.matrix.elements[12]).toBe(10);
    binding.preview();
    expect(target.position.x).toBeCloseTo(20);
    expect(target.rotation.z).toBeCloseTo(Math.PI / 2);
    expect(target.scale.x).toBeCloseTo(2);
    expect(target.getWorldPosition(new Vector3()).x).toBeCloseTo(120);
    expect(block).toEqual(saved);

    binding.restore();
    expect(target.matrix.toArray()).toEqual(saved.metadata.matrix);
    timeline.composition("level").sequence.position = 2;
    expect(target.matrix.toArray()).toEqual(saved.metadata.matrix);
    binding.dispose();
    timeline.dispose();
  });

  it("uses stable block IDs across renaming and separates page compositions", () => {
    const { block, target, timeline } = fixture();
    const first = bindBlockTransform(timeline, "level-a", block, target);
    timeline.editor.transaction((tx) =>
      tx.set(first.object.props.position.x, 42),
    );
    first.dispose();
    const renamed = bindBlockTransform(
      timeline,
      "level-a",
      { ...block, name: "New name" },
      target,
    );
    expect(renamed.object).toBe(first.object);
    expect(renamed.object.value.position.x).toBe(42);
    const other = bindBlockTransform(timeline, "level-b", block, new Group());
    expect(other.object.value.position.x).toBe(10);
    renamed.dispose();
    other.dispose();
    timeline.dispose();
  });

  it("restores on disposal and ignores subsequent clock changes", () => {
    const { block, target, timeline } = fixture();
    const binding = bindBlockTransform(timeline, "level", block, target);
    timeline.editor.transaction((tx) =>
      tx.set(binding.object.props.position.x, 90),
    );
    binding.preview();
    expect(target.position.x).toBe(90);
    binding.dispose();
    binding.dispose();
    binding.preview();
    timeline.editor.transaction((tx) =>
      tx.set(binding.object.props.position.x, 120),
    );
    expect(target.matrix.toArray()).toEqual(block.metadata.matrix);
    expect(target.matrixAutoUpdate).toBe(false);
    timeline.dispose();
  });
});
