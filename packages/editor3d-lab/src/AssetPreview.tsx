import { useMemo } from "react";
import {
  assemblyPlacement,
  createProject,
  DocumentStore,
  type ProjectDocument,
  type ResourceRepository,
} from "@k511/core";
import { Viewport } from "./Viewport";
const noop = () => {};
export function AssetPreview({
  document,
  assetId,
  resources,
}: {
  document: ProjectDocument;
  assetId: string;
  resources: ResourceRepository;
}) {
  const key = JSON.stringify([document.assets, document.resources, assetId]);
  const store = useMemo(
    () =>
      new DocumentStore({
        ...createProject("library-preview"),
        assets: document.assets,
        resources: document.resources,
        instances: [assemblyPlacement(assetId, "preview-instance", "Preview")],
      }),
    [key],
  );
  return (
    <Viewport
      store={store}
      resources={resources}
      selectedId={null}
      mode="translate"
      onSelect={noop}
      onReady={noop}
      previewOnly
    />
  );
}
