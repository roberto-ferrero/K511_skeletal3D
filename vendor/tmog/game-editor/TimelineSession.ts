import type { Graph } from "@shared/types/pageGraph";
import type { Matrix4Tuple } from "@shared/types/math";

import { TimelineLevel, activeBlockIds } from "./TimelineLevel";
import {
  changedChannels,
  channelValue,
  type Channel,
  type EditTarget,
  type TransformProperty,
  type Axis,
} from "./timelineChannels";
import { readTimelineTransform, transformMatrix } from "./timelineTransforms";
import { snapshotFingerprint, type TimelineSnapshot } from "./timelineSnapshot";
import {
  persistenceError,
  timelineSnapshotApi,
  type TimelinePersistenceError,
  type TimelineSnapshotRepository,
} from "./timelineSnapshotApi";

export type TimelinePersistenceState = {
  status: "idle" | "loading" | "ready" | "error";
  dirty: boolean;
  saving: boolean;
  error?: TimelinePersistenceError;
};

type PersistenceEntry = {
  state: TimelinePersistenceState;
  baseline: TimelineSnapshot;
  current: TimelineSnapshot;
  fingerprint: string;
  revision: number | null;
  load?: Promise<void>;
  save?: Promise<boolean>;
};

const idlePersistence: TimelinePersistenceState = {
  status: "idle",
  dirty: false,
  saving: false,
};

export type TransformEdit = {
  readonly active: boolean;
  update(matrices: Map<string, Matrix4Tuple>): boolean;
  commit(): Map<string, Matrix4Tuple> | undefined;
  cancel(): void;
};

/** Owns per-level timeline drafts; saves never write to the project graph. */
export class TimelineSession {
  private readonly pages = new Map<string, TimelineLevel>();
  private readonly listeners = new Set<() => void>();
  private activeKey?: string;
  private revision = 0;
  private poseRevision = 0;
  private graph?: Graph | null;
  private drafts = new Map<string, Matrix4Tuple>();
  private edit?: TransformEdit;
  private readonly persistence = new Map<string, PersistenceEntry>();
  private readonly viewEditCancellers = new Set<() => void>();

  constructor(
    private readonly repository: TimelineSnapshotRepository = timelineSnapshotApi,
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getRevision = () => this.revision;
  getPoseRevision = () => this.poseRevision;
  private notify = (model = false) => {
    this.poseRevision++;
    if (model) this.revision++;
    this.listeners.forEach((listener) => listener());
  };

  getLevel(projectId: string, pageId: string) {
    const key = JSON.stringify([projectId, pageId]);
    let level = this.pages.get(key);
    if (!level) {
      level = new TimelineLevel(
        projectId,
        pageId,
        this.notify,
        this.cancelEdit,
        () => this.documentChanged(key),
      );
      this.pages.set(key, level);
      const snapshot = level.snapshot();
      this.persistence.set(key, {
        state: { ...idlePersistence },
        baseline: snapshot,
        current: snapshot,
        fingerprint: snapshotFingerprint(snapshot),
        revision: null,
      });
    }
    return level;
  }

  private documentChanged(key: string) {
    const entry = this.persistence.get(key);
    const level = this.pages.get(key);
    if (!entry || !level) return;
    entry.current = level.snapshot();
    entry.state = {
      ...entry.state,
      dirty: snapshotFingerprint(entry.current) !== entry.fingerprint,
    };
  }

  getPersistence(projectId: string, pageId: string): TimelinePersistenceState {
    return (
      this.persistence.get(JSON.stringify([projectId, pageId]))?.state ??
      idlePersistence
    );
  }

  ensureLoaded(projectId: string, pageId: string): Promise<void> {
    const level = this.getLevel(projectId, pageId);
    const key = JSON.stringify([projectId, pageId]);
    const entry = this.persistence.get(key)!;
    if (entry.load) return entry.load;
    if (entry.state.status === "ready") return Promise.resolve();
    entry.state = { ...entry.state, status: "loading", error: undefined };
    this.notify(true);
    const startingSnapshot = entry.current;
    entry.load = (async () => {
      try {
        const loaded = await this.repository.load(projectId, pageId);
        if (this.persistence.get(key) !== entry) return;
        entry.baseline = loaded?.snapshot ?? entry.baseline;
        entry.fingerprint = snapshotFingerprint(entry.baseline);
        entry.revision = loaded?.revision ?? null;
        // The UI blocks edits while loading. Still protect a draft made by
        // another consumer rather than overwrite it with a late response.
        if (entry.current === startingSnapshot && !entry.state.dirty) {
          level.restore(entry.baseline, this.graph);
          entry.current = level.snapshot();
        }
        entry.state = {
          status: "ready",
          saving: false,
          dirty: snapshotFingerprint(entry.current) !== entry.fingerprint,
        };
      } catch (error) {
        if (this.persistence.get(key) !== entry) return;
        entry.state = {
          ...entry.state,
          status: "error",
          error: persistenceError(error, "load"),
        };
      } finally {
        if (this.persistence.get(key) === entry) {
          entry.load = undefined;
          this.notify(true);
        }
      }
    })();
    return entry.load;
  }

  save(projectId: string, pageId: string): Promise<boolean> {
    const key = JSON.stringify([projectId, pageId]);
    const entry = this.persistence.get(key);
    if (!entry || entry.state.status !== "ready") return Promise.resolve(false);
    if (entry.save) return entry.save;
    this.cancelPendingEdits();
    if (!entry.state.dirty) return Promise.resolve(true);
    const snapshot = entry.current;
    entry.state = { ...entry.state, saving: true, error: undefined };
    this.notify(true);
    entry.save = (async () => {
      try {
        const saved = await this.repository.save(snapshot, entry.revision);
        if (this.persistence.get(key) !== entry) return false;
        entry.baseline = snapshot;
        entry.fingerprint = snapshotFingerprint(snapshot);
        entry.revision = saved.revision;
        entry.state = {
          ...entry.state,
          dirty: snapshotFingerprint(entry.current) !== entry.fingerprint,
        };
        return true;
      } catch (error) {
        if (this.persistence.get(key) === entry)
          entry.state = {
            ...entry.state,
            error: persistenceError(error, "save"),
          };
        return false;
      } finally {
        if (this.persistence.get(key) === entry) {
          entry.save = undefined;
          entry.state = { ...entry.state, saving: false };
          this.notify(true);
        }
      }
    })();
    return entry.save;
  }

  hasUnsavedChanges = () =>
    [...this.persistence.values()].some(
      ({ state }) => state.dirty || state.saving,
    );

  isSaving = () =>
    [...this.persistence.values()].some(({ state }) => state.saving);

  async saveAll(): Promise<boolean> {
    for (const [key, entry] of this.persistence) {
      if (!entry.state.dirty && !entry.state.saving) continue;
      const [projectId, pageId] = JSON.parse(key) as [string, string];
      if (!(await this.save(projectId, pageId))) return false;
    }
    // Edits during the request remain pending and must prevent navigation.
    return !this.hasUnsavedChanges();
  }

  discardAll(): void {
    this.cancelPendingEdits();
    for (const [key, entry] of this.persistence) {
      if (!entry.state.dirty || entry.state.saving) continue;
      this.pages.get(key)!.restore(entry.baseline, this.graph);
      entry.current = entry.baseline;
      entry.state = { ...entry.state, dirty: false, error: undefined };
    }
    this.notify(true);
  }

  getTimeline(projectId: string, pageId: string) {
    return this.getLevel(projectId, pageId).timeline;
  }

  syncGraph(graph?: Graph | null) {
    if (
      this.graph &&
      graph &&
      (this.graph.blocks !== graph.blocks ||
        this.graph.selected_block_client_id !==
          graph.selected_block_client_id ||
        this.graph.multiselected_block_client_ids !==
          graph.multiselected_block_client_ids)
    )
      this.cancelEdit();
    this.graph = graph;
    const key =
      graph?.id && graph.page_client_id
        ? JSON.stringify([graph.id, graph.page_client_id])
        : undefined;
    if (key !== this.activeKey) {
      if (this.activeKey) this.pages.get(this.activeKey)?.setVisible(false);
      this.stopPreview();
      this.activeKey = key;
      this.notify(true);
    }
    if (graph && key) this.pages.get(key)?.sync(graph);
  }

  addSelection(graph: Graph): string[] {
    this.syncGraph(graph);
    const ids = activeBlockIds(graph);
    const selected = new Set(graph.multiselected_block_client_ids);
    if (graph.selected_block_client_id)
      selected.add(graph.selected_block_client_id);
    const level = this.getLevel(graph.id, graph.page_client_id);
    const unsupported: string[] = [];
    for (const id of selected) {
      const block = graph.blocks.get(id);
      if (!ids.has(id) || !block || block.deleted || block.type !== "object3d")
        continue;
      try {
        level.add(block);
      } catch {
        unsupported.push(block.name);
      }
    }
    return unsupported;
  }

  getPreviewMatrix = (id: string): Matrix4Tuple | undefined =>
    this.drafts.get(id) ??
    (this.activeKey
      ? this.pages.get(this.activeKey)?.matrices.get(id)
      : undefined);

  private get activeLevel() {
    return this.activeKey ? this.pages.get(this.activeKey) : undefined;
  }

  channel(id: string, channel: Channel) {
    return (
      this.activeLevel?.channel(id, channel) ?? {
        controlled: false,
        editable: true,
      }
    );
  }

  evaluatedValue(id: string) {
    return this.activeLevel?.bindings.get(id)?.object.value;
  }

  inspectorInitialKey(id: string, channel: Channel) {
    return this.activeLevel?.inspectorInitialKey(id, channel);
  }

  inspectorEditable(id: string, channel: Channel) {
    return (
      !this.channel(id, channel).controlled ||
      !!this.inspectorInitialKey(id, channel)
    );
  }

  setInspectorInitialValue(
    id: string,
    channel: Channel,
    expected: NonNullable<ReturnType<TimelineSession["inspectorInitialKey"]>>,
    value: number,
  ): boolean {
    if (!Number.isFinite(value)) return false;
    const key = this.inspectorInitialKey(id, channel);
    if (
      !key ||
      key.sheetId !== expected.sheetId ||
      key.objectKey !== expected.objectKey ||
      key.trackId !== expected.trackId ||
      key.keyframeId !== expected.keyframeId
    )
      return false;
    this.cancelEdit();
    this.activeLevel!.timeline.store.transaction(
      "Edit initial keyframe",
      (tx) => tx.updateKeyframe(key, { value }),
    );
    return true;
  }

  destination(targets: EditTarget[]): "timeline" | "editor" | undefined {
    const destinations = new Set<string>();
    for (const target of targets)
      for (const channel of target.channels) {
        const state = this.channel(target.id, channel);
        if (!state.editable) return undefined;
        destinations.add(state.controlled ? "timeline" : "editor");
      }
    return destinations.size === 1
      ? ([...destinations][0] as "timeline" | "editor")
      : undefined;
  }

  beginEdit(targets: EditTarget[]): TransformEdit | undefined {
    this.cancelEdit();
    const destination = this.destination(targets);
    if (!destination) return undefined;
    const level = this.activeLevel;
    const before = new Map(
      targets.map(({ id }) => {
        const matrix =
          this.getPreviewMatrix(id) ??
          this.graph?.blocks.get(id)?.metadata.matrix;
        return [id, matrix && readTimelineTransform(matrix)] as const;
      }),
    );
    if ([...before.values()].some((value) => !value)) return undefined;
    const gesture =
      destination === "timeline"
        ? level!.timeline.store.beginGesture("Transform objects")
        : undefined;
    const position = level?.timeline.player.position;
    let active = true;
    let latest = new Map<string, Matrix4Tuple>();
    let unsubscribe = () => {};
    const finish = () => {
      active = false;
      unsubscribe();
      this.drafts = new Map();
      this.edit = undefined;
    };
    const edit: TransformEdit = {
      get active() {
        return active;
      },
      update: (matrices) => {
        if (!active) return false;
        try {
          const values = targets.map((target) => {
            const matrix = matrices.get(target.id);
            if (!matrix) throw new Error("Missing transform");
            const value = readTimelineTransform(matrix);
            if (
              changedChannels(before.get(target.id)!, value).some(
                (channel) => !target.channels.includes(channel),
              )
            )
              throw new Error("Transform affects a locked channel");
            return { ...target, value };
          });
          gesture?.update((tx) => {
            for (const target of values)
              for (const channel of target.channels) {
                const property = level!.bindings
                  .get(target.id)!
                  .object.getProperty(channel.split("."))!;
                const track = level!.timeline.editor.getTrackFor(property);
                const key = track?.snapshot.keyframes.find(
                  (key) => Math.abs(key.position - position!) < 1e-6,
                );
                const value = channelValue(target.value, channel);
                if (key && track)
                  tx.updateKeyframe(
                    { ...track.address, keyframeId: key.id },
                    { value },
                  );
                else throw new Error("No keyframe at current time");
              }
          });
          latest = new Map(matrices);
          if (!gesture) this.drafts = latest;
          this.notify();
          return true;
        } catch {
          return false;
        }
      },
      commit: () => {
        if (!active) return undefined;
        finish();
        gesture?.commit();
        this.notify();
        if (destination !== "editor") return undefined;
        return new Map(
          [...latest].map(([id, matrix]) => {
            const base = readTimelineTransform(
              this.graph!.blocks.get(id)!.metadata.matrix,
            );
            const value = readTimelineTransform(matrix);
            for (const channel of targets.find((target) => target.id === id)!
              .channels) {
              const [property, axis] = channel.split(".") as [
                TransformProperty,
                Axis,
              ];
              base[property][axis] = value[property][axis];
            }
            return [id, transformMatrix(base)];
          }),
        );
      },
      cancel: () => {
        if (!active) return;
        finish();
        gesture?.cancel();
        this.notify();
      },
    };
    this.edit = edit;
    unsubscribe =
      level?.timeline.player.subscribe((state) => {
        if (state.position !== position || state.playing) edit.cancel();
      }, false) ?? unsubscribe;
    return edit;
  }

  cancelEdit = () => this.edit?.cancel();

  registerViewEditCanceller(cancel: () => void): () => void {
    this.viewEditCancellers.add(cancel);
    return () => {
      this.viewEditCancellers.delete(cancel);
    };
  }

  cancelPendingEdits = () => {
    this.cancelEdit();
    this.viewEditCancellers.forEach((cancel) => cancel());
  };

  isPreviewing = () =>
    this.activeKey
      ? (this.pages.get(this.activeKey)?.previewing ?? false)
      : false;

  stopPreview = () => {
    this.cancelEdit();
    this.pages.forEach((level) => level.stop());
  };

  dispose(): void {
    this.cancelPendingEdits();
    this.viewEditCancellers.clear();
    for (const level of this.pages.values()) level.dispose();
    this.pages.clear();
    this.persistence.clear();
    this.activeKey = undefined;
    this.notify(true);
  }
}
