import { describe, expect, it } from "vitest";
import { Object3D } from "three";
import { threePoseAdapter } from "@k511/three";
import { createProject, DocumentStore } from "@k511/core";
import type { AnimationClock } from "@tmog/timeline411/core";
import {
  createDemoSnapshot,
  DemoPlayer,
} from "../packages/editor3d-lab/src/timelineDemo";
class ManualClock implements AnimationClock {
  time = 0;
  next = 0;
  callbacks = new Map<number, (time: number) => void>();
  now() {
    return this.time;
  }
  request(callback: (time: number) => void) {
    const id = ++this.next;
    this.callbacks.set(id, callback);
    return id;
  }
  cancel(id: number) {
    this.callbacks.delete(id);
  }
  advance(ms: number) {
    this.time += ms;
    const callbacks = [...this.callbacks.values()];
    this.callbacks.clear();
    callbacks.forEach((callback) => callback(this.time));
  }
}
describe("shared Timeline411 and Three.js boundary", () => {
  it("round-trips one definition, isolates two clocks/poses, and leaves authored history untouched", () => {
    const snapshot = createDemoSnapshot();
    const definition = JSON.parse(snapshot);
    const clockA = new ManualClock();
    const clockB = new ManualClock();
    const a = new DemoPlayer(snapshot, "A", clockA);
    const b = new DemoPlayer(snapshot, "B", clockB);
    const store = new DocumentStore(createProject());
    a.player.play({ loop: false });
    clockA.advance(1000);
    expect(a.player.position).toBe(1);
    expect(a.pose.position[0]).toBeCloseTo(1);
    expect(b.player.position).toBe(0);
    expect(b.pose.position[0]).toBe(0);
    b.player.seek(2);
    expect(b.pose.position[0]).toBeCloseTo(2);
    expect(a.player.position).toBe(1);
    const view = new Object3D();
    threePoseAdapter.applyTransform(view, a.pose);
    expect(view.position.x).toBeCloseTo(1);
    view.position.x = 99;
    expect(a.pose.position[0]).toBeCloseTo(1);
    expect(JSON.parse(a.timeline.stringify())).toEqual(definition);
    expect(JSON.parse(b.timeline.stringify())).toEqual(definition);
    expect(store.canUndo).toBe(false);
    expect(store.document).toEqual(createProject());
    a.dispose();
    b.dispose();
    expect(clockA.callbacks.size + clockB.callbacks.size).toBe(0);
  });
});
