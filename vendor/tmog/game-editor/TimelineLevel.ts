import { createTimeline } from "@features/timeline/core/timeline";
import {
  registerTimelineObjectPropertyCatalog,
  isTimelinePropertyActive,
} from "@features/timeline/core/propertyCatalog";
import type { TimelineObject } from "@features/timeline/core/objectApi";
import type { Block, Graph } from "@shared/types/pageGraph";
import type { Matrix4Tuple } from "@shared/types/math";

import {
  readTimelineTransform,
  transformMatrix,
  type TimelineTransform,
} from "./timelineTransforms";
import { channels, type Channel, type ChannelState } from "./timelineChannels";
import {
  parseTimelineSnapshot,
  type TimelineSnapshot,
} from "./timelineSnapshot";

type Binding = {
  name: string;
  base: string;
  status: "present" | "missing" | "unsupported";
  object: TimelineObject<TimelineTransform>;
  defaults: TimelineTransform;
};

export function activeBlockIds(graph: Graph): Set<string> {
  const ids = new Set<string>();
  const visit = (id: string) => {
    if (ids.has(id)) return;
    const block = graph.blocks.get(id);
    if (!block || block.deleted) return;
    ids.add(id);
    for (const child of graph.block_children.get(id) ?? []) visit(child);
  };
  for (const id of graph.block_ids) visit(id);
  return ids;
}

/** Per-level animation document plus transient poses, never graph operations. */
export class TimelineLevel {
  readonly timeline;
  readonly bindings = new Map<string, Binding>();
  readonly matrices = new Map<string, Matrix4Tuple>();
  private readonly unsubscribe: (() => void)[] = [];
  private muted = false;
  private visible = false;
  private disposed = false;
  previewing = false;

  constructor(
    readonly projectId: string,
    readonly pageId: string,
    private readonly notify: (model?: boolean) => void,
    private readonly cancelEdit: () => void = () => {},
    private readonly documentChanged: () => void = () => {},
  ) {
    this.timeline = createTimeline({
      id: JSON.stringify([projectId, pageId]),
      document: {
        definitionVersion: "0.4.0",
        revisionHistory: [],
        sheetsById: {
          [pageId]: {
            staticOverrides: { byObject: {} },
            sequence: {
              type: "PositionalSequence",
              length: 3,
              subUnitsPerUnit: 30,
              tracksByObject: {},
            },
          },
        },
      },
    });
    const changed = () => {
      if (!this.muted) this.documentChanged();
      this.notify(true);
      this.preview();
    };
    this.unsubscribe.push(
      this.timeline.on("document:change", changed),
      this.timeline.on("document:preview", () => this.preview()),
      this.timeline.on("sequence:position", () => this.preview()),
    );
  }

  hasObject(id: string) {
    const sheet = this.timeline.document.sheetsById[this.pageId];
    return (
      Object.prototype.hasOwnProperty.call(
        sheet.staticOverrides.byObject,
        id,
      ) ||
      Object.prototype.hasOwnProperty.call(
        sheet.sequence?.tracksByObject ?? {},
        id,
      )
    );
  }

  get count() {
    return [...this.bindings.keys()].filter((id) => this.hasObject(id)).length;
  }

  add(block: Extract<Block, { type: "object3d" }>) {
    const defaults = readTimelineTransform(block.metadata.matrix);
    this.muted = true;
    try {
      if (!this.bindings.has(block.client_id)) {
        this.bind(block.client_id, defaults, {
          name: block.name,
          base: JSON.stringify(block.metadata.matrix),
          status: "present",
        });
      } else if (!this.hasObject(block.client_id)) {
        this.timeline.store.transaction("Add object", (tx) =>
          tx.ensureObject({ sheetId: this.pageId, objectKey: block.client_id }),
        );
      }
    } finally {
      this.muted = false;
    }
    this.documentChanged();
    this.notify(true);
  }

  private bind(
    id: string,
    defaults: TimelineTransform,
    state: Pick<Binding, "name" | "base" | "status">,
  ) {
    const object = this.timeline.composition(this.pageId).object(id, defaults);
    this.bindings.set(id, { ...state, object, defaults });
    registerTimelineObjectPropertyCatalog(object, {
      objectType: "tmog.object3d",
      initialKeyframe: true,
      properties: (["position", "rotation", "scale"] as const).map(
        (property) => ({
          path: [property],
          read: () =>
            readTimelineTransform(JSON.parse(this.bindings.get(id)!.base))[
              property
            ],
        }),
      ),
    });
  }

  snapshot(): TimelineSnapshot {
    return {
      formatVersion: 1,
      projectId: this.projectId,
      pageClientId: this.pageId,
      bindings: Object.fromEntries(
        [...this.bindings]
          .filter(([id]) => this.hasObject(id))
          .map(([id, binding]) => [
            id,
            {
              objectType: "tmog.object3d" as const,
              defaults: JSON.parse(
                JSON.stringify(binding.defaults),
              ) as TimelineTransform,
            },
          ]),
      ),
      document: this.timeline.serialize(),
    };
  }

  restore(snapshot: TimelineSnapshot, graph?: Graph | null) {
    const parsed = parseTimelineSnapshot(snapshot, this.projectId, this.pageId);
    this.cancelEdit();
    this.muted = true;
    try {
      for (const binding of this.bindings.values()) binding.object.detach();
      this.bindings.clear();
      this.matrices.clear();
      this.timeline.replaceDocument(parsed.document);
      for (const [id, binding] of Object.entries(parsed.bindings)) {
        this.bind(id, binding.defaults, {
          name: id,
          base: JSON.stringify(transformMatrix(binding.defaults)),
          status: "missing",
        });
      }
      // Registering a tracks-only object can add an empty static override.
      // Preserve exactly the persisted document and start with empty history.
      this.timeline.replaceDocument(parsed.document);
    } finally {
      this.muted = false;
    }
    if (graph?.id === this.projectId && graph.page_client_id === this.pageId)
      this.sync(graph);
    this.preview();
    this.notify(true);
  }

  sync(graph: Graph) {
    const ids = activeBlockIds(graph);
    let changed = false;
    this.muted = true;
    try {
      for (const [id, binding] of this.bindings) {
        const block = ids.has(id) ? graph.blocks.get(id) : undefined;
        const nextBase = block
          ? JSON.stringify(block.metadata.matrix)
          : binding.base;
        const status =
          block?.type === "object3d" && !block.deleted
            ? binding.status === "unsupported" && binding.base === nextBase
              ? "unsupported"
              : "present"
            : "missing";
        if (binding.status !== status || binding.base !== nextBase) {
          binding.status = status;
          binding.base = nextBase;
          changed = true;
          if (block?.type === "object3d" && status === "present") {
            try {
              binding.object.initialValue = readTimelineTransform(
                block.metadata.matrix,
              );
            } catch {
              binding.status = "unsupported";
            }
          }
        }
        if (block && binding.name !== block.name) {
          binding.name = block.name;
          changed = true;
        }
      }
    } finally {
      this.muted = false;
    }
    if (changed) {
      this.preview();
      this.notify(true);
    }
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (!visible) this.stop();
    else this.preview();
  }

  channel(id: string, channel: Channel): ChannelState {
    const binding = this.bindings.get(id);
    if (!this.visible || !this.previewing || binding?.status !== "present")
      return { controlled: false, editable: true };
    const property = binding.object.getProperty(channel.split("."))!;
    const controlled = isTimelinePropertyActive(
      this.timeline.document,
      property,
    );
    const anyControlled = channels.some((key) =>
      isTimelinePropertyActive(
        this.timeline.document,
        binding.object.getProperty(key.split("."))!,
      ),
    );
    if (anyControlled && this.timeline.player.playing)
      return { controlled, editable: false };
    const track = this.timeline.editor.getTrackFor(property);
    return {
      controlled,
      editable:
        !controlled ||
        !!track?.snapshot.keyframes.some(
          (key) =>
            Math.abs(key.position - this.timeline.player.position) < 1e-6,
        ),
    };
  }

  inspectorInitialKey(id: string, channel: Channel) {
    if (!this.channel(id, channel).controlled) return undefined;
    const property = this.bindings
      .get(id)!
      .object.getProperty(channel.split("."))!;
    const track = this.timeline.editor.getTrackFor(property);
    const keys = track?.snapshot.keyframes;
    return track &&
      keys?.length === 1 &&
      keys[0].initial &&
      keys[0].position === 0
      ? { ...track.address, keyframeId: keys[0].id }
      : undefined;
  }

  private preview() {
    if (this.muted || !this.visible) return;
    const previous = this.previewing;
    this.matrices.clear();
    for (const [id, binding] of this.bindings) {
      if (binding.status !== "present" || !this.hasObject(id)) continue;
      const matrix = transformMatrix(binding.object.value);
      if (matrix.every(Number.isFinite)) this.matrices.set(id, matrix);
    }
    this.previewing = this.matrices.size > 0;
    this.notify(previous !== this.previewing);
  }

  stop() {
    if (this.disposed) return;
    this.cancelEdit();
    const wasMuted = this.muted;
    this.muted = true;
    this.timeline.player.pause();
    const changed = this.previewing;
    this.previewing = false;
    this.matrices.clear();
    this.muted = wasMuted;
    if (changed) this.notify(true);
  }

  dispose() {
    if (this.disposed) return;
    this.setVisible(false);
    this.unsubscribe.forEach((unsubscribe) => unsubscribe());
    this.timeline.dispose();
    this.disposed = true;
  }
}
