import { createTimeline, Timeline411 } from "@tmog/timeline411/core";
import type { AnimationClock } from "@tmog/timeline411/core";
import { identityTransform, type Transform } from "@k511/core";

/** Author once, serialize once; each player gets a separate runtime/store. */
export function createDemoSnapshot(): string {
  let nextId = 0;
  const author = createTimeline({
    id: "calibration-author",
    idFactory: (prefix) => prefix + "-" + ++nextId,
  });
  const sheet = author.composition("Calibration");
  const object = sheet.object("probe", { x: 0 });
  author.editor.transaction((transaction) => {
    transaction.sequence(object.props.x);
    transaction.setDuration(sheet.id, 4);
  });
  sheet.sequence.position = 4;
  author.editor.transaction((transaction) =>
    transaction.set(object.props.x, 4),
  );
  const snapshot = author.stringify();
  author.dispose();
  return snapshot;
}
export class DemoPlayer {
  readonly timeline: Timeline411;
  readonly pose: Transform = identityTransform();
  private unsubscribe: () => void;
  constructor(snapshot: string, id: string, clock?: AnimationClock) {
    this.timeline = new Timeline411(JSON.parse(snapshot), { id, clock });
    this.unsubscribe = this.timeline.bindObject(
      "Calibration",
      "probe",
      { x: 0 },
      (value) => {
        this.pose.position[0] = Number(value.x);
      },
    );
  }
  get player() {
    return this.timeline.player;
  }
  dispose() {
    this.unsubscribe();
    this.timeline.dispose();
  }
}
