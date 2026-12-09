import { assetIcon } from "./assetPresentation";
import { useEffect, useState } from "react";
import { Button, Select } from "@tmog/react";
import { useTranslation } from "react-i18next";
import { HierarchyTree, PanelHeader, type HierarchyNode } from "@k511/ds";
import {
  placeAsset,
  removeInstance,
  type DocumentStore,
  type ResourceRepository,
} from "@k511/core";
import { type SceneViewport } from "@k511/three";
import { TransformInspector } from "./TransformInspector";
import { InstanceInspector } from "./InstanceInspector";
import { Viewport } from "./Viewport";
const id = () => "composition-" + crypto.randomUUID();
export function AssemblyEditor({
  preview,
  resources,
  contextName,
  excludedAssetIds = [],
  onPendingChange,
}: {
  preview: DocumentStore;
  resources: ResourceRepository;
  contextName: string;
  excludedAssetIds?: string[];
  onPendingChange?(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const instancePanelTitle = t("instancesIn", {
    name: contextName.trim() || preview.document.name,
  });
  const [, refresh] = useState(0);
  useEffect(
    () => preview.subscribe(() => refresh((value) => value + 1)),
    [preview],
  );
  const [selectedId, rawSelect] = useState<string | null>(
    preview.document.instances[0]?.id ?? null,
  );
  const [viewport, setViewport] = useState<SceneViewport | null>(null);
  const [assetId, setAssetId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"translate" | "rotate" | "scale">(
    "translate",
  );
  const document = preview.document,
    selected = document.instances.find(
      (instance) => instance.id === selectedId,
    );
  function attempt(action: () => void) {
    try {
      action();
      setError("");
    } catch (error) {
      setError(String(error));
    }
  }
  function hierarchy(parentId: string | null): HierarchyNode[] {
    return document.instances
      .filter((instance) => instance.parentId === parentId)
      .map((instance) => {
        const asset = document.assets.find(
          (asset) => asset.id === instance.assetId,
        );
        return {
          id: instance.id,
          label: instance.name,
          labelClassName: "instance-name",
          description: asset?.name,
          descriptionLabel: asset
            ? t("instanceSourceAsset", { name: asset.name })
            : undefined,
          descriptionClassName: "asset-name",
          icon: assetIcon(asset),
          children: hierarchy(instance.id),
        };
      });
  }
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) setError("");
  }, [pending]);
  useEffect(() => onPendingChange?.(pending), [pending, onPendingChange]);
  function setSelected(id: string | null) {
    if (pending) {
      setError(t("pendingChildFields"));
      return;
    }
    rawSelect(id);
  }
  return (
    <div className="assembly-composer">
      <div className="library-actions">
        <Button
          size="xs"
          variant="ghost"
          disabled={!preview.canUndo || pending}
          onClick={() => preview.undo()}
        >
          {t("undoChildEdit")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!preview.canRedo || pending}
          onClick={() => preview.redo()}
        >
          {t("redoChildEdit")}
        </Button>
        <Button size="xs" variant="ghost" onClick={() => viewport?.frameAll()}>
          {t("frameAll")}
        </Button>
        {(["translate", "rotate", "scale"] as const).map((tool) => (
          <Button
            key={tool}
            size="xs"
            variant={mode === tool ? "primary" : "ghost"}
            disabled={preview.isPreviewing}
            onClick={() => setMode(tool)}
          >
            {t(tool)}
          </Button>
        ))}
        <Button
          size="xs"
          variant="ghost"
          icon="trash-2"
          title={t("deleteSelectionHint")}
          disabled={!selected || preview.isPreviewing || pending}
          onClick={() => {
            if (selected) preview.execute(removeInstance(selected.id));
          }}
        >
          {t("deleteSelection")}
        </Button>
      </div>
      <div className="composer-columns">
        <section className="composer-children">
          <PanelHeader
            title={
              <>
                {t("instancesIn", { name: "" })}
                <span className="asset-name">
                  {contextName.trim() || preview.document.name}
                </span>
              </>
            }
          />
          <div className="panel-body composer-children-body">
            <Select
              className="asset-name-field"
              renderOption={({ option }) => (
                <span className="asset-name">{option.label}</span>
              )}
              label={t("childAsset")}
              value={assetId}
              onChange={setAssetId}
              searchable
              comboboxProps={{ withinPortal: false }}
              data={document.assets
                .filter((asset) => !excludedAssetIds.includes(asset.id))
                .map((asset) => ({
                  value: asset.id,
                  label: asset.name,
                }))}
            />
            <Button
              size="sm"
              disabled={!assetId || preview.isPreviewing || pending}
              onClick={() =>
                attempt(() => {
                  const nodeId = id();
                  preview.execute(placeAsset(assetId!, nodeId));
                  setSelected(nodeId);
                })
              }
            >
              {t("addChild")}
            </Button>
            <HierarchyTree
              nodes={hierarchy(null)}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
              ariaLabel={instancePanelTitle}
              emptyLabel={t("emptyAssembly")}
            />
          </div>
        </section>
        <section className="composer-view">
          <PanelHeader title={t("viewport")} />
          <div className="composer-stage">
            <Viewport
              store={preview}
              resources={resources}
              selectedId={selected?.id ?? null}
              mode={mode}
              onSelect={setSelected}
              onReady={setViewport}
            />
          </div>
          {selected && (
            <div className="composer-inspectors">
              <TransformInspector
                key={selected.id}
                instance={selected}
                store={preview}
              />
              <InstanceInspector
                key={"instance-" + selected.id}
                onPendingChange={onPendingChange ? setPending : undefined}
                instance={selected}
                store={preview}
              />
            </div>
          )}
        </section>
      </div>
      {error && (
        <p role="alert">
          {t("compositionError")} {error}
        </p>
      )}
    </div>
  );
}
