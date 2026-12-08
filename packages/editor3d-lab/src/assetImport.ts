import {
  addAsset,
  normalizeAssetScopes,
  createProject,
  DocumentStore,
  type ResourceRepository,
  type ResourceRecord,
  type AssetDefinition,
} from "@k511/core";
import {
  decodeGlb,
  GlbImportError,
  MAX_GLB_BYTES,
  type GlbWarning,
} from "@k511/three";

export interface ImportSource {
  name: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export type ImportState = {
  status: "idle" | "loading" | "ready" | "error" | "cancelled";
  name?: string;
  error?: GlbImportError;
  warnings?: GlbWarning[];
  instanceId?: string;
};
export class AssetImport {
  state: ImportState = { status: "idle" };
  private generation = 0;
  private last?: ImportSource;
  private listeners = new Set<() => void>();
  constructor(
    private readonly store: DocumentStore,
    private readonly resources: ResourceRepository,
    private readonly decode = decodeGlb,
    private readonly id = () => crypto.randomUUID(),
  ) {}
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  private publish(state: ImportState) {
    this.state = state;
    for (const listener of this.listeners) listener();
  }
  cancel() {
    this.generation++;
    if (this.state.status === "loading")
      this.publish({ status: "cancelled", name: this.state.name });
  }
  retry() {
    if (this.last) return this.start(this.last);
  }
  async start(source: ImportSource) {
    const generation = ++this.generation;
    this.last = source;
    this.publish({ status: "loading", name: source.name });
    let stagedId: string | undefined;
    try {
      if (!/\.glb$/i.test(source.name) || source.size > MAX_GLB_BYTES)
        throw new GlbImportError(
          "invalidGlb",
          "Choose a .glb file of at most 64 MiB.",
        );
      let bytes: Uint8Array;
      try {
        bytes = new Uint8Array(await source.arrayBuffer());
      } catch {
        throw new GlbImportError("readFailure");
      }
      if (generation !== this.generation) return;
      const model = await this.decode(bytes);
      const warnings = model.warnings;
      const info = model.info;
      model.dispose();
      if (generation !== this.generation) return;
      const resourceId = "resource-" + this.id(),
        assetId = "asset-" + this.id(),
        instanceId = "instance-" + this.id();
      const name =
        source.name
          .replace(/\.glb$/i, "")
          .trim()
          .slice(0, 160) || "GLB";
      const record: ResourceRecord = {
        id: resourceId,
        name: source.name.slice(0, 160),
        mimeType: "model/gltf-binary",
        byteLength: bytes.length,
      };
      const asset: AssetDefinition = {
        version: 1,
        id: assetId,
        name,
        revision: 1,
        kind: "mesh",
        source: { type: "resource", resourceId, ...(info ? { info } : {}) },
        material: { color: "#ffffff" },
      };
      if (await this.resources.get(resourceId))
        throw new GlbImportError("readFailure", "Resource ID already exists.");
      if (generation !== this.generation) return;
      stagedId = resourceId;
      await this.resources.put(record, bytes);
      if (generation !== this.generation) {
        await this.resources.remove(resourceId);
        stagedId = undefined;
        return;
      }
      if (this.store.isPreviewing) throw new GlbImportError("busy");
      const normalized = normalizeAssetScopes({
        ...createProject(),
        assets: [asset],
      }).assets[0];
      this.store.execute(addAsset(normalized, instanceId, record));
      stagedId = undefined; // Keep bytes through undo/redo until the session ends.
      this.publish({
        status: "ready",
        name: source.name,
        warnings,
        instanceId,
      });
    } catch (error) {
      if (stagedId) await this.resources.remove(stagedId);
      if (generation === this.generation)
        this.publish({
          status: "error",
          name: source.name,
          error:
            error instanceof GlbImportError
              ? error
              : new GlbImportError(
                  "readFailure",
                  error instanceof Error ? error.message : "",
                ),
        });
    }
  }
}
