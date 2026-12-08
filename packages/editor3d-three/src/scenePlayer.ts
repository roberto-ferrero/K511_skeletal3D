import {
  assetClipOptions,
  type AssetDefinition,
  type EventRule,
} from "@k511/core";
import { NestedPlayback, type NestedPose } from "./nestedPlayback";

export type Occurrence = { instanceId: string; path: string[] };
type Running = Occurrence & {
  assetId: string;
  clipId: string;
  startedAt: number;
  duration: number;
};
const MAX_CHAIN = 32;

/**
 * Runs the event rules of a scene while it is being tested. Each occurrence
 * (a placed copy, at any nesting depth) plays independently. It never writes
 * the project: stopping the test leaves everything as authored.
 */
export class ScenePlayer {
  private playback: NestedPlayback;
  private assets: Map<string, AssetDefinition>;
  private running = new Map<string, Running>();
  /** Human-readable trace of what fired, newest last. */
  readonly log: string[] = [];
  constructor(
    assets: readonly AssetDefinition[],
    private readonly instances: readonly { id: string; assetId: string }[],
  ) {
    this.assets = new Map(assets.map((asset) => [asset.id, asset]));
    this.playback = new NestedPlayback(assets);
  }
  private key(at: Occurrence) {
    return JSON.stringify([at.instanceId, at.path]);
  }
  /** The asset placed at an occurrence, following nested node IDs. */
  assetAt(at: Occurrence): AssetDefinition | undefined {
    let asset = this.assets.get(
      this.instances.find((i) => i.id === at.instanceId)?.assetId ?? "",
    );
    for (const nodeId of at.path) {
      if (asset?.kind !== "assembly") return undefined;
      asset = this.assets.get(
        asset.nodes.find((node) => node.id === nodeId)?.assetId ?? "",
      );
    }
    return asset;
  }
  private rules(asset: AssetDefinition | undefined): readonly EventRule[] {
    return asset?.kind === "assembly" ? asset.rules : [];
  }
  private apply(rule: EventRule, at: Occurrence, now: number, depth: number) {
    const asset = this.assetAt(at);
    if (!asset || depth > MAX_CHAIN) return;
    const action = rule.action;
    // Rules act on the occurrence that received the event.
    if (action.type === "stop") {
      this.running.delete(this.key(at));
      this.log.push("stop · " + asset.name);
      return;
    }
    if (action.type !== "play") return;
    const option = assetClipOptions(asset).find((c) => c.id === action.clipId);
    if (!option) return;
    const key = this.key(at);
    if (action.policy === "ignore" && this.running.has(key)) return;
    this.running.set(key, {
      ...at,
      assetId: asset.id,
      clipId: option.id,
      startedAt: now,
      duration: option.duration,
    });
    this.log.push("play · " + asset.name + " · " + option.name);
  }
  /**
   * A click on a rendered occurrence. The deepest occurrence that has a
   * click rule handles it, so a part can react before its container.
   */
  click(at: Occurrence, now: number): boolean {
    for (let depth = at.path.length; depth >= 0; depth--) {
      const target = {
          instanceId: at.instanceId,
          path: at.path.slice(0, depth),
        },
        rules = this.rules(this.assetAt(target)).filter(
          (rule) => rule.source.type === "click",
        );
      if (!rules.length) continue;
      for (const rule of rules) this.apply(rule, target, now, 0);
      return true;
    }
    return false;
  }
  /** Ends finished clips and fires their "when it ends" rules, in order. */
  advance(now: number) {
    for (let chain = 0; chain < MAX_CHAIN; chain++) {
      const finished = [...this.running.values()]
        .filter((run) => now - run.startedAt >= run.duration)
        .sort((a, b) => a.startedAt + a.duration - (b.startedAt + b.duration));
      if (!finished.length) return;
      for (const run of finished) {
        const key = this.key(run);
        if (this.running.get(key) !== run) continue;
        this.running.delete(key);
        const end = run.startedAt + run.duration;
        for (const rule of this.rules(this.assets.get(run.assetId)))
          if (
            rule.source.type === "complete" &&
            rule.source.clipId === run.clipId
          )
            // The next clip starts exactly where this one ended.
            this.apply(rule, run, end, chain + 1);
      }
    }
  }
  isPlaying(at: Occurrence) {
    return this.running.has(this.key(at));
  }
  /** Poses at `now`: default clips everywhere, overridden by running clips. */
  poses(now: number): NestedPose[] {
    const out = this.playback.evaluate([], now, this.instances);
    for (const run of this.running.values()) {
      const asset = this.assets.get(run.assetId);
      if (!asset) continue;
      out.push(
        ...this.playback.clipPoses(
          asset,
          run.clipId,
          Math.min(run.duration, Math.max(0, now - run.startedAt)),
          { instanceId: run.instanceId, path: run.path },
        ),
      );
    }
    return out;
  }
  dispose() {
    this.playback.dispose();
    this.running.clear();
  }
}
