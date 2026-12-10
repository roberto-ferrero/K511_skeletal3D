import { ViewportTools } from "./ViewportTools";
import { useEffect, useRef, useState } from "react";
import { Button } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  SceneViewport,
  type ViewportContext,
  type RigViewportState,
  type PathViewportState,
  type ImportedViewportState,
  type ModelState,
  type NavigationState,
  type ViewState,
} from "@k511/three";
import type { DocumentStore, ResourceRepository } from "@k511/core";
export interface ViewportProps {
  store: DocumentStore;
  resources: ResourceRepository;
  selectedId: string | null;
  mode: "translate" | "rotate" | "scale";
  context?: ViewportContext;
  previewOnly?: boolean;
  transformDisabled?: boolean;
  rigEditing?: RigViewportState;
  pathEditing?: PathViewportState;
  importedEditing?: ImportedViewportState;
  viewMemory?: { current: ViewState | null };
  onActivate?(id: string): void;
  onExitContext?(): void;
  onDropAsset?(id: string, position: [number, number, number]): void;
  onSelect(id: string | null): void;
  onReady(viewport: SceneViewport | null): void;
}
export function Viewport({
  store,
  resources,
  selectedId,
  mode,
  onSelect,
  onReady,
  context,
  previewOnly,
  transformDisabled,
  rigEditing,
  pathEditing,
  importedEditing,
  viewMemory,
  onActivate,
  onExitContext,
  onDropAsset,
}: ViewportProps) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<SceneViewport | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const activate = useRef(onActivate);
  activate.current = onActivate;
  const exitContext = useRef(onExitContext);
  exitContext.current = onExitContext;
  const contextRef = useRef(context);
  contextRef.current = context;
  const [failed, setFailed] = useState(false);
  const [navigation, setNavigation] = useState<NavigationState | null>(null);
  const [, refresh] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const [missingParts, setMissingParts] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [models, setModels] = useState<ModelState[]>([]);
  useEffect(
    () =>
      store.subscribe(() => {
        setInvalid(false);
        refresh((v) => v + 1);
      }),
    [store],
  );
  useEffect(() => {
    if (!host.current) return;
    setFailed(false);
    setInvalid(false);
    try {
      if (!("WebGL2RenderingContext" in window))
        throw new Error("WebGL2 unavailable");
      viewport.current = new SceneViewport(
        host.current,
        store,
        {
          onSelect: (id) => select.current(id),
          onViewChanged: (state) =>
            setNavigation((before) =>
              JSON.stringify(before) === JSON.stringify(state) ? before : state,
            ),
          onActivate: (id) => activate.current?.(id),
          onExitContext: () => exitContext.current?.(),
          onInvalidTransform: () => setInvalid(true),
          onContextLost: () => setFailed(true),
          onResourcesChanged: (states) => {
            setModels(states);
            if (previewOnly) viewport.current?.frameAll();
          },
          onMissingParts: setMissingParts,
        },
        {},
        resources,
      );
      viewport.current.setReadOnly(Boolean(previewOnly));
      viewport.current.setContext(contextRef.current);
      if (viewMemory?.current) viewport.current.setView(viewMemory.current);
      else viewport.current.frameAll();
      setNavigation(viewport.current.getNavigationState());
      onReady(viewport.current);
    } catch {
      setFailed(true);
      onReady(null);
    }
    return () => {
      if (viewMemory && viewport.current)
        viewMemory.current = viewport.current.getView();
      viewport.current?.dispose();
      viewport.current = null;
      onReady(null);
    };
  }, [store, resources, onReady, attempt, previewOnly, viewMemory]);
  useEffect(() => {
    viewport.current?.setRigEditing(rigEditing);
  }, [rigEditing, attempt, store]);
  useEffect(() => {
    viewport.current?.setPathEditing(pathEditing);
  }, [pathEditing, attempt, store]);
  useEffect(() => {
    viewport.current?.setImportedEditing(importedEditing);
  }, [importedEditing, attempt, store]);
  const contextKey = JSON.stringify(context);
  useEffect(() => {
    viewport.current?.setContext(contextRef.current);
  }, [contextKey]);
  useEffect(() => {
    viewport.current?.setSelection(selectedId);
    setInvalid(false);
  }, [selectedId, attempt, store, resources, onReady, previewOnly, viewMemory]);
  useEffect(() => {
    viewport.current?.setMode(mode);
  }, [mode, attempt, store, resources, onReady, previewOnly, viewMemory]);
  useEffect(() => {
    const canvas = host.current?.querySelector("canvas");
    canvas?.setAttribute("aria-label", t("sceneCanvas"));
    canvas?.setAttribute("role", "img");
  }, [t, attempt, store, resources, onReady, previewOnly, viewMemory]);
  return (
    <div
      className="viewport-stage"
      onDragOver={(event) => {
        if (
          onDropAsset &&
          event.dataTransfer.types.includes("application/x-k511-library")
        ) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        try {
          const item = JSON.parse(
            event.dataTransfer.getData("application/x-k511-library"),
          );
          const position = viewport.current?.dropPosition(
            event.clientX,
            event.clientY,
          );
          if (item.kind === "asset" && typeof item.id === "string" && position)
            onDropAsset?.(item.id, position);
        } catch {
          /* Foreign drag payloads are ignored. */
        }
      }}
    >
      <div
        className="viewport-canvas"
        ref={host}
        aria-label={t("sceneCanvas")}
      />
      {!previewOnly && !failed && (
        <ViewportTools
          store={store}
          selectedId={selectedId}
          viewport={viewport.current}
          navigation={navigation}
          transformDisabled={transformDisabled}
        />
      )}
      {failed && (
        <div className="viewport-fallback" role="alert">
          <h3>{t("webglUnavailable")}</h3>
          <p>{t("webglHint")}</p>
          <Button size="sm" onClick={() => setAttempt((value) => value + 1)}>
            {t("retryViewport")}
          </Button>
        </div>
      )}
      {invalid && !failed && (
        <div className="viewport-notice" role="alert">
          {t("invalidTransform")}
        </div>
      )}
      {missingParts && !failed && (
        <div className="viewport-notice" role="alert">
          {t("missingGlbPart")}
        </div>
      )}
      {!failed && models.some((model) => model.status !== "ready") && (
        <div className="viewport-notice" role="status" aria-live="polite">
          {models.some((model) => model.status === "loading") && (
            <p>{t("loadingResources")}</p>
          )}
          {models
            .filter((model) => model.status === "error")
            .map((model) => (
              <p key={model.id}>
                {t("importErrors." + model.error?.code)} {model.error?.message}
              </p>
            ))}
          {models.some((model) => model.status === "error") && (
            <Button
              size="xs"
              onClick={() => viewport.current?.retryResources()}
            >
              {t("retryResources")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
