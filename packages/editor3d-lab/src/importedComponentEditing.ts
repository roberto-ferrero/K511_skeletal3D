import { useEffect, useState } from "react";
import type { AssemblyAsset, ResourceRepository, Transform } from "@k511/core";
import {
  decodeGlb,
  importedComponents,
  importedNodeId,
  type ImportedComponent,
} from "@k511/three";
export type ComponentEditMode = "base" | "animation";
export type ComponentAnimationSnapshot = {
  poses: ReadonlyMap<string, Transform>;
};
export type ComponentAnimationController = {
  subscribe(listener: () => void): () => void;
  getSnapshot(): ComponentAnimationSnapshot;
  pause(): void;
  /** Drops the bones posed by hand without a key. */
  resetPose(): void;
  edit(
    component: ImportedComponent,
    channel: keyof Transform,
    value: Transform,
  ): void;
};
export function useImportedComponents(
  resources: ResourceRepository,
  asset?: AssemblyAsset | null,
) {
  const id = asset?.importedModel?.resourceId;
  const [loaded, setLoaded] = useState<{
    id: string;
    nodes: ImportedComponent[];
    error?: string;
  } | null>(null);
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      const record = await resources.get(id);
      if (!record) throw new Error("Imported model bytes are unavailable.");
      const model = await decodeGlb(record.bytes);
      try {
        if (!cancelled)
          setLoaded({ id, nodes: importedComponents(model.scene) });
      } finally {
        model.dispose();
      }
    })().catch((error) => {
      if (!cancelled) setLoaded({ id, nodes: [], error: String(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [id, resources]);
  const overrides = asset?.importedModel?.overrides ?? [];
  return {
    loading: Boolean(id && loaded?.id !== id),
    error: id && loaded?.id === id ? loaded.error : undefined,
    nodes:
      id && loaded?.id === id
        ? loaded.nodes.map((node) => {
            const override = overrides.find(
              (o) => importedNodeId(o.nodePath) === node.id,
            );
            return {
              ...node,
              transform: override?.transform ?? node.transform,
              visible: override?.visible ?? node.visible,
              material: override?.material ?? node.material,
            };
          })
        : [],
  };
}
