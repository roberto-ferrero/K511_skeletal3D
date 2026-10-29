import { Material, Mesh, Object3D } from "three";
import type { ResourceRepository } from "@k511/core";
import { decodeGlb, GlbImportError, type DecodedGlb } from "./glb";
export type ModelState = {
  id: string;
  status: "loading" | "ready" | "error";
  error?: GlbImportError;
};
type Entry = ModelState & {
  model?: DecodedGlb;
  references: number;
  revision: number;
};
/** Source geometry, textures and images live until the final scene lease is released. */
export class ResourceModels {
  version = 0;
  private entries = new Map<string, Entry>();
  private listeners = new Set<() => void>();
  private disposed = false;
  constructor(
    private readonly repository: ResourceRepository,
    private readonly decode = decodeGlb,
  ) {}
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  get states() {
    return [...this.entries.values()].map(({ id, status, error }) => ({
      id,
      status,
      error,
    }));
  }
  revision(id: string) {
    return this.entries.get(id)?.revision ?? 0;
  }
  private emit() {
    this.version++;
    for (const listener of this.listeners) listener();
  }
  /** Borrowed lookup. Call retain() before keeping references; get() alone does not acquire a lease. */
  get(id: string): Object3D | undefined {
    if (!this.entries.has(id) && !this.disposed) {
      const entry: Entry = {
        id,
        status: "loading",
        references: 0,
        revision: 0,
      };
      this.entries.set(id, entry);
      void this.load(entry);
    }
    return this.entries.get(id)?.model?.scene;
  }
  retain(id: string): () => void {
    if (this.disposed) throw new Error("ResourceModels has been disposed");
    this.get(id);
    const entry = this.entries.get(id)!;
    entry.references++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--entry.references === 0 && this.entries.get(id) === entry) {
        this.entries.delete(id);
        entry.model?.dispose();
      }
    };
  }
  private async load(entry: Entry) {
    const current = () =>
      !this.disposed && this.entries.get(entry.id) === entry;
    try {
      const resource = await this.repository.get(entry.id);
      if (!current()) return;
      if (!resource) throw new GlbImportError("resourceMissing", entry.id);
      if (
        resource.record.mimeType !== "model/gltf-binary" ||
        resource.bytes.length !== resource.record.byteLength
      )
        throw new GlbImportError("invalidGlb", "Invalid resource metadata.");
      const model = await this.decode(resource.bytes);
      if (!current()) {
        model.dispose();
        return;
      }
      entry.model = model;
      entry.status = "ready";
      entry.error = undefined;
    } catch (error) {
      if (!current()) return;
      entry.status = "error";
      entry.error =
        error instanceof GlbImportError
          ? error
          : new GlbImportError("readFailure");
    }
    entry.revision++;
    this.emit();
  }
  retry() {
    if (this.disposed) return;
    for (const entry of this.entries.values())
      if (entry.status === "error") {
        entry.status = "loading";
        entry.error = undefined;
        entry.revision++;
        void this.load(entry);
      }
    this.emit();
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.listeners.clear();
    for (const entry of this.entries.values()) entry.model?.dispose();
    this.entries.clear();
  }
}
/** Pose nodes and materials are private; source geometry/textures must remain immutable. */
export function cloneModel(source: Object3D, recursive = true): Object3D {
  const clone = source.clone(recursive),
    materials = new Map<Material, Material>();
  clone.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const copy = (material: Material) => {
      if (!materials.has(material)) materials.set(material, material.clone());
      return materials.get(material)!;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(copy)
      : copy(object.material);
  });
  return clone;
}
/** Release only private material state. The source owner releases geometry/textures. */
export function disposeInstanceModel(root: Object3D) {
  const materials = new Set<Material>();
  root.traverse((object) => {
    if (object instanceof Mesh)
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material])
        materials.add(material);
  });
  materials.forEach((material) => material.dispose());
}
