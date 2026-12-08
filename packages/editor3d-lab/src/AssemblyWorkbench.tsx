import { useEffect, useRef, useState } from "react";
import { Button, Input, Modal } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  assemblyAsset,
  assemblyPlacement,
  createAssembly,
  createProject,
  DocumentStore,
  isRootMaterialColorOverride,
  validateAssembly,
  type AssemblyCreation,
  type ResourceRepository,
} from "@k511/core";
import {
  assemblyFromSelection,
  decodeGlb,
  glbPartsToAssembly,
} from "@k511/three";
import { AssemblyEditor } from "./AssemblyEditor";

const id = () => "composition-" + crypto.randomUUID();
type Props = {
  store: DocumentStore;
  resources: ResourceRepository;
  selectedIds: string[];
  onSelect(id: string): void;
  compact?: boolean;
};
export function AssemblyWorkbench({
  store,
  resources,
  selectedIds,
  onSelect,
  compact = false,
}: Props) {
  const { t } = useTranslation();
  const [seed, setSeed] = useState<AssemblyCreation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const selected =
    selectedIds.length === 1
      ? store.document.instances.find(
          (instance) => instance.id === selectedIds[0],
        )
      : undefined;
  const asset =
    selected &&
    store.document.assets.find((asset) => asset.id === selected.assetId);
  function compose(fromSelection: boolean) {
    try {
      const baseline = store.authoredDocument,
        assetId = id();
      const prepared = fromSelection
        ? assemblyFromSelection(
            baseline,
            selectedIds,
            assetId,
            t("assemblyDefault"),
          )
        : {
            assembly: assemblyAsset(assetId, t("assemblyDefault")),
            replaceIds: [],
          };
      setSeed({
        ...prepared,
        baseline,
        placement: assemblyPlacement(assetId, id(), prepared.assembly.name),
      });
      setError("");
    } catch (error) {
      setError(String(error));
    }
  }
  function copy() {
    if (asset?.kind !== "assembly") return;
    const assetId = id();
    setSeed({
      baseline: store.authoredDocument,
      assembly: {
        ...asset,
        id: assetId,
        name: (asset.name + " " + t("copySuffix")).slice(0, 160),
        revision: 1,
      },
      replaceIds: [],
      placement: assemblyPlacement(assetId, id(), asset.name),
    });
    setError("");
  }
  async function convert() {
    if (
      !selected ||
      asset?.kind !== "mesh" ||
      asset.source.type !== "resource" ||
      asset.source.part
    )
      return;
    const token = ++generation.current,
      baseline = store.authoredDocument;
    setBusy(true);
    setError("");
    try {
      if (
        selected.overrides.some(
          (override) => !isRootMaterialColorOverride(override),
        )
      )
        throw new Error(t("conversionOverrides"));
      const resource = await resources.get(asset.source.resourceId);
      if (token !== generation.current) return;
      if (!resource) throw new Error(t("importErrors.resourceMissing"));
      const model = await decodeGlb(resource.bytes);
      try {
        if (token !== generation.current) return;
        if (JSON.stringify(store.authoredDocument) !== JSON.stringify(baseline))
          throw new Error(t("composerStale"));
        const converted = glbPartsToAssembly(
          model.scene,
          asset.source.resourceId,
          id(),
          (asset.name + " " + t("assemblyDefault")).slice(0, 160),
          id,
        );
        for (const node of converted.assembly.nodes)
          node.overrides = selected.overrides;
        setSeed({
          ...converted,
          baseline,
          replaceIds: [selected.id],
          placement: {
            ...selected,
            assetId: converted.assembly.id,
            overrides: [],
          },
        });
      } finally {
        model.dispose();
      }
    } catch (error) {
      if (token === generation.current) setError(String(error));
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }
  return (
    <div className="assembly-actions">
      <div className="library-actions">
        <Button
          aria-label={t("newAssembly")}
          title={t("newAssembly")}
          icon={compact ? "boxes" : undefined}
          size="xs"
          disabled={store.isPreviewing || busy}
          onClick={() => compose(false)}
        >
          {!compact && t("newAssembly")}
        </Button>
        <Button
          aria-label={t("assemblyFromSelection")}
          title={t("assemblyFromSelection")}
          icon={compact ? "group" : undefined}
          size="xs"
          variant="secondary"
          disabled={!selectedIds.length || store.isPreviewing || busy}
          onClick={() => compose(true)}
        >
          {!compact && t("assemblyFromSelection")}
        </Button>
        {asset?.kind === "assembly" && (
          <Button
            aria-label={t("composeCopy")}
            title={t("composeCopy")}
            icon={compact ? "copy" : undefined}
            size="xs"
            variant="ghost"
            disabled={busy || store.isPreviewing}
            onClick={copy}
          >
            {!compact && t("composeCopy")}
          </Button>
        )}
        {asset?.kind === "mesh" &&
          asset.source.type === "resource" &&
          !asset.source.part &&
          !asset.source.info?.boneCount &&
          !asset.source.info?.clips.length && (
            <Button
              aria-label={t("convertGlbParts")}
              title={t("convertGlbParts")}
              icon={compact ? "component" : undefined}
              size="xs"
              variant="ghost"
              disabled={busy || store.isPreviewing}
              onClick={() => void convert()}
            >
              {!compact && t("convertGlbParts")}
            </Button>
          )}
      </div>
      <p className="muted">
        {t(compact ? "selectionShort" : "multiSelectionHint", {
          count: selectedIds.length,
        })}
      </p>
      {busy && (
        <div role="status">
          <p>{t("convertingParts")}</p>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              generation.current++;
              setBusy(false);
            }}
          >
            {t("cancel")}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert">
          {t("compositionError")} {error}
        </p>
      )}
      {seed && (
        <AssemblyComposer
          seed={seed}
          store={store}
          resources={resources}
          onClose={() => setSeed(null)}
          onSelect={onSelect}
        />
      )}
    </div>
  );
}

function AssemblyComposer({
  seed,
  store,
  resources,
  onClose,
  onSelect,
}: Omit<Props, "selectedIds"> & { seed: AssemblyCreation; onClose(): void }) {
  const { t } = useTranslation();
  const [preview] = useState(
    () =>
      new DocumentStore({
        ...createProject("assembly-composer", seed.assembly.name),
        assets: [...seed.baseline.assets, ...(seed.partAssets ?? [])],
        resources: seed.baseline.resources,
        instances: seed.assembly.nodes.map((node) => ({
          ...node,
          overrides: node.overrides ?? [],
        })),
      }),
  );
  const [, refresh] = useState(0);
  useEffect(
    () => preview.subscribe(() => refresh((value) => value + 1)),
    [preview],
  );
  const [name, setName] = useState(seed.assembly.name),
    [error, setError] = useState("");
  function publish() {
    try {
      const assembly = validateAssembly(preview.document, {
        ...seed.assembly,
        name,
        nodes: preview.document.instances,
      });
      store.execute(
        createAssembly({
          ...seed,
          assembly,
          placement: {
            ...seed.placement,
            name:
              seed.replaceIds.length === 1 &&
              seed.replaceIds[0] === seed.placement.id
                ? seed.placement.name
                : assembly.name,
          },
        }),
      );
      onSelect(seed.placement.id);
      onClose();
    } catch (error) {
      setError(String(error));
    }
  }
  return (
    <Modal
      opened
      size="lg"
      fullScreen
      onClose={onClose}
      title={t("assemblyComposer")}
      closeButtonProps={{ "aria-label": t("cancel") }}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={preview.isPreviewing || store.isPreviewing}
            onClick={publish}
          >
            {t("createAssemblyAsset")}
          </Button>
        </>
      }
    >
      <div className="assembly-composer">
        <p>{t("composerContext")}</p>
        <p>
          {t(
            seed.replaceIds.includes(seed.placement.id)
              ? "composerConversion"
              : seed.replaceIds.length
                ? "composerReplace"
                : "composerCopy",
          )}
        </p>
        <Input
          className="asset-name-field"
          label={t("assemblyName")}
          value={name}
          maxLength={160}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <AssemblyEditor
          preview={preview}
          resources={resources}
          contextName={name}
        />
        {error && (
          <p role="alert">
            {t("compositionError")} {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
