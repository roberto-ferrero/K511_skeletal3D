import { assetIcon } from "./assetPresentation";
import { AssetPreview } from "./AssetPreview";
import { HierarchyTree, type HierarchyNode } from "@k511/ds";
import { useEffect, useState, type FormEvent } from "react";
import {
  Button,
  ColorInput,
  Input,
  Modal,
  NumberInput,
  Select,
} from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  addAsset,
  createLibraryFolder,
  moveLibraryItem,
  renameLibraryItem,
  type LibraryItem,
  primitiveAsset,
  pathAsset,
  placeAsset,
  suggestInstanceName,
  type AssetDefinition,
  type DocumentStore,
  type PrimitiveShape,
  type ResourceRepository,
} from "@k511/core";
import { AssetImport } from "./assetImport";

export function AssetLibrary({
  store,
  resources,
  onSelect,
  onEditAsset,
  onPlaceAsset,
  draft,
  disabled = false,
}: {
  store: DocumentStore;
  resources: ResourceRepository;
  onSelect(id: string): void;
  onEditAsset?(id: string): void;
  onPlaceAsset?(id: string): void;
  /**
   * The asset open in the editor with its unsaved changes: its icon shows
   * the draft's type (a rig just created or bound as a skin) before saving.
   */
  draft?: AssetDefinition | null;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const [importer] = useState(() => new AssetImport(store, resources));
  const [state, setState] = useState(importer.state);
  const [dialog, setDialog] = useState<"primitive" | "import" | null>(null);
  const [selectedItem, setSelectedItem] = useState<LibraryItem | null>(null);
  const [naming, setNaming] = useState<"create" | "rename" | null>(null);
  const [itemName, setItemName] = useState("");
  const [libraryError, setLibraryError] = useState("");
  const [placingAsset, setPlacingAsset] = useState<string | null>(null);
  /** "Path", "Path 2"…: library names stay distinguishable. */
  function uniqueName(wanted: string) {
    const taken = new Set(
      store.document.assets.map((a) => a.name.toLowerCase()),
    );
    let name = wanted;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = wanted + " " + n;
    return name;
  }
  useEffect(() => {
    const off = importer.subscribe(() => {
      setState(importer.state);
      if (importer.state.status === "ready" && importer.state.instanceId)
        onSelect(importer.state.instanceId);
    });
    return () => {
      off();
      importer.cancel();
    };
  }, [importer, onSelect]);
  const project = store.document;
  useEffect(() => {
    if (!selectedItem) return;
    const items =
      selectedItem.kind === "asset"
        ? project.assets
        : (project.library?.folders ?? []);
    if (!items.some((item) => item.id === selectedItem.id))
      setSelectedItem(null);
  }, [project, selectedItem]);
  const selectedAsset =
    selectedItem?.kind === "asset"
      ? project.assets.find((a) => a.id === selectedItem.id)
      : undefined;
  const itemKey = (item: LibraryItem) => item.kind + ":" + item.id;
  const fromKey = (key: string): LibraryItem => ({
    kind: key.startsWith("folder:") ? "folder" : "asset",
    id: key.slice(key.indexOf(":") + 1),
  });
  const folders = project.library?.folders ?? [];
  function tree(parentId: string | null): HierarchyNode[] {
    return [
      ...folders
        .filter((folder) => folder.parentId === parentId)
        .map((folder) => ({
          id: itemKey({ kind: "folder", id: folder.id }),
          label: folder.name,
          icon: "folder" as const,
          branch: true,
          children: tree(folder.id),
        })),
      ...project.assets
        .filter(
          (asset) =>
            (project.library?.assetFolders[asset.id] ?? null) === parentId,
        )
        .map((asset) => ({
          id: itemKey({ kind: "asset", id: asset.id }),
          label: asset.name,
          icon: assetIcon(draft?.id === asset.id ? draft : asset),
          labelClassName: "asset-name",
        })),
    ];
  }
  function move(item: LibraryItem, folder: string | null) {
    try {
      store.execute(moveLibraryItem(item, folder));
      setLibraryError("");
    } catch (error) {
      setLibraryError(String(error));
    }
  }
  function drop(event: React.DragEvent, folder: string | null) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    try {
      const item = JSON.parse(
        event.dataTransfer.getData("application/x-k511-library"),
      );
      if (
        (item.kind === "asset" || item.kind === "folder") &&
        typeof item.id === "string"
      )
        move(item, folder);
    } catch {
      /* Ignore other applications' drags. */
    }
  }
  function rename(event: FormEvent) {
    event.preventDefault();
    try {
      if (naming === "create") {
        const parent =
          selectedItem?.kind === "folder"
            ? selectedItem.id
            : selectedAsset
              ? (project.library?.assetFolders[selectedAsset.id] ?? null)
              : null;
        const id = "folder-" + crypto.randomUUID();
        store.execute(createLibraryFolder(id, itemName, parent));
        setSelectedItem({ kind: "folder", id });
      } else if (selectedItem)
        store.execute(
          renameLibraryItem(store.authoredDocument, selectedItem, itemName),
        );
      setNaming(null);
      setLibraryError("");
    } catch (error) {
      setLibraryError(String(error));
    }
  }
  return (
    <>
      <div className="library-preview" aria-label={t("assetPreview")}>
        {selectedAsset ? (
          <AssetPreview
            document={project}
            assetId={selectedAsset.id}
            resources={resources}
          />
        ) : (
          <p className="muted">{t("previewEmpty")}</p>
        )}
        {selectedAsset && (
          <span className="preview-caption asset-name">
            {selectedAsset.name}
          </span>
        )}
      </div>
      <div className="library-actions library-tools">
        <Button
          aria-label={t("addPrimitive")}
          title={t("addPrimitive")}
          data-tour="add-primitive"
          size="xs"
          icon="plus"
          disabled={store.isPreviewing || disabled}
          onClick={() => setDialog("primitive")}
        />
        <Button
          aria-label={t("path.addPath")}
          title={t("path.addPath")}
          data-tour="add-path"
          size="xs"
          variant="ghost"
          icon="spline"
          disabled={store.isPreviewing || disabled}
          onClick={() => {
            // A path starts as one point, opened right away to draw it.
            const asset = pathAsset(
              "asset-" + crypto.randomUUID(),
              uniqueName(t("path.newName")),
            );
            const id = "instance-" + crypto.randomUUID();
            store.execute(addAsset(asset, id));
            onSelect(id);
            onEditAsset?.(asset.id);
          }}
        />
        <Button
          data-tour="import-glb"
          aria-label={t("importGlb")}
          title={t("importGlb")}
          size="xs"
          variant="secondary"
          icon="upload"
          disabled={state.status === "loading" || disabled}
          onClick={() => setDialog("import")}
        />
      </div>

      <div className="library-actions library-tools">
        <Button
          aria-label={t("newFolder")}
          title={t("newFolder")}
          size="xs"
          variant="ghost"
          icon="folder-plus"
          disabled={disabled}
          onClick={() => {
            setItemName("");
            setLibraryError("");
            setNaming("create");
          }}
        />
        <Button
          aria-label={t("renameLibraryItem")}
          title={t("renameLibraryItem")}
          size="xs"
          variant="ghost"
          icon="pencil"
          disabled={!selectedItem || disabled}
          onClick={() => {
            setItemName(
              selectedAsset?.name ??
                folders.find((f) => f.id === selectedItem?.id)?.name ??
                "",
            );
            setLibraryError("");
            setNaming("rename");
          }}
        />
        <Button
          aria-label={t("placeSelected")}
          data-tour="place-asset"
          title={t("placeSelected")}
          size="xs"
          variant="ghost"
          icon="plus"
          disabled={!selectedAsset || disabled}
          onClick={() =>
            selectedAsset &&
            (onPlaceAsset
              ? onPlaceAsset(selectedAsset.id)
              : setPlacingAsset(selectedAsset.id))
          }
        />
      </div>
      <div
        className="library-root-drop"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("application/x-k511-library"))
            event.preventDefault();
        }}
        onDrop={(event) => drop(event, null)}
      >
        <Button size="xs" variant="ghost" onClick={() => setSelectedItem(null)}>
          {t("libraryRoot")}
        </Button>
        <span className="muted">
          {project.assets.length} {t("libraryItems")}
        </span>
      </div>
      <div className="library-scroll" data-tour="library-tree">
        <HierarchyTree
          nodes={tree(null)}
          selectedId={selectedItem ? itemKey(selectedItem) : null}
          ariaLabel={t("libraryItems")}
          emptyLabel={t("emptyLibrary")}
          onSelect={(key) => setSelectedItem(fromKey(key))}
          onActivate={(key) => {
            const item = fromKey(key);
            setSelectedItem(item);
            if (item.kind === "asset" && !disabled) onEditAsset?.(item.id);
          }}
          onDragStart={(key, event) => {
            if (disabled) {
              event.preventDefault();
              return;
            }
            event.dataTransfer.setData(
              "application/x-k511-library",
              JSON.stringify(fromKey(key)),
            );
            event.dataTransfer.effectAllowed = "copyMove";
          }}
          onDrop={(key, event) => {
            const item = fromKey(key);
            if (item.kind === "folder") drop(event, item.id);
          }}
        />
      </div>
      <p className="muted library-instructions">{t("libraryGestures")}</p>
      {libraryError && !naming && <p role="alert">{libraryError}</p>}
      <Modal
        opened={naming !== null}
        title={t(naming === "create" ? "newFolder" : "renameLibraryItem")}
        onClose={() => setNaming(null)}
        closeButtonProps={{ "aria-label": t("cancel") }}
      >
        <form className="asset-form" onSubmit={rename}>
          <Input
            className={
              naming === "rename" && selectedItem?.kind === "asset"
                ? "asset-name-field"
                : undefined
            }
            label={t("libraryItemName")}
            value={itemName}
            maxLength={160}
            onChange={(event) => setItemName(event.currentTarget.value)}
          />
          {libraryError && <p role="alert">{libraryError}</p>}
          <Button type="submit">{t("applyLibraryName")}</Button>
        </form>
      </Modal>
      {state.status !== "idle" && (
        <div
          className="import-feedback"
          aria-live="polite"
          role={state.status === "error" ? "alert" : "status"}
          aria-busy={state.status === "loading"}
        >
          <strong>{t("importState." + state.status)}</strong>
          <p className="import-filename">{state.name}</p>
          {state.error && (
            <>
              <p>{t("importErrors." + state.error.code)}</p>
              <p className="muted">{state.error.message}</p>
            </>
          )}
          {state.warnings?.map((warning) => (
            <p key={warning}>{t("importWarnings." + warning)}</p>
          ))}
          {state.status === "loading" && (
            <Button size="xs" variant="ghost" onClick={() => importer.cancel()}>
              {t("cancelImport")}
            </Button>
          )}
          {(state.status === "error" || state.status === "cancelled") && (
            <Button size="xs" onClick={() => void importer.retry()}>
              {t("retryImport")}
            </Button>
          )}
        </div>
      )}
      <Modal
        opened={dialog === "import"}
        onClose={() => setDialog(null)}
        title={t("importGlb")}
        closeButtonProps={{ "aria-label": t("cancel") }}
      >
        <p className="muted">{t("glbHint")}</p>
        <Input
          type="file"
          data-tour="glb-file"
          label={t("glbFile")}
          accept=".glb,model/gltf-binary"
          size="sm"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) {
              setDialog(null);
              void importer.start(file);
            }
            event.currentTarget.value = "";
          }}
        />
      </Modal>
      {dialog === "primitive" && (
        <PrimitiveDialog
          store={store}
          onClose={() => setDialog(null)}
          onSelect={onSelect}
        />
      )}
      {placingAsset &&
        project.assets.some((asset) => asset.id === placingAsset) && (
          <PlacementDialog
            key={placingAsset}
            assetId={placingAsset}
            store={store}
            onSelect={onSelect}
            onClose={() => setPlacingAsset(null)}
          />
        )}
    </>
  );
}
function PlacementDialog({
  assetId,
  store,
  onSelect,
  onClose,
}: {
  assetId: string;
  store: DocumentStore;
  onSelect(id: string): void;
  onClose(): void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(() =>
    suggestInstanceName(store.document, assetId),
  );
  const [error, setError] = useState(false);
  function place(event: FormEvent) {
    event.preventDefault();
    try {
      const id = "instance-" + crypto.randomUUID();
      store.execute(placeAsset(assetId, id, name));
      onSelect(id);
      onClose();
    } catch {
      setError(true);
    }
  }
  return (
    <Modal
      opened
      onClose={onClose}
      title={t("placeInstance")}
      closeButtonProps={{ "aria-label": t("cancel") }}
    >
      <form className="asset-form" onSubmit={place}>
        <Input
          size="sm"
          className="instance-name-field"
          label={t("instanceName")}
          value={name}
          maxLength={160}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setError(false);
          }}
          error={error ? t("instanceNameError") : undefined}
        />
        <p className="muted">{t("placementHint")}</p>
        <Button
          type="submit"
          data-tour="place-instance"
          disabled={store.isPreviewing}
        >
          {t("placeInstance")}
        </Button>
      </form>
    </Modal>
  );
}
function PrimitiveDialog({
  store,
  onClose,
  onSelect,
}: {
  store: DocumentStore;
  onClose(): void;
  onSelect(id: string): void;
}) {
  const { t } = useTranslation();
  const [shape, setShape] = useState<PrimitiveShape>("box");
  const [name, setName] = useState("");
  const [color, setColor] = useState("#42aaff");
  const [roughness, setRoughness] = useState<string | number>(0.65);
  const [metalness, setMetalness] = useState<string | number>(0.05);
  const [error, setError] = useState(false);
  function create(event: FormEvent) {
    event.preventDefault();
    try {
      if (typeof roughness !== "number" || typeof metalness !== "number")
        throw new Error("Invalid material");
      const asset = primitiveAsset(
        "asset-" + crypto.randomUUID(),
        name.trim() || t("shapes." + shape),
        shape,
        { color, roughness, metalness },
      );
      const id = "instance-" + crypto.randomUUID();
      store.execute(addAsset(asset, id));
      onSelect(id);
      onClose();
    } catch {
      setError(true);
    }
  }
  return (
    <Modal
      opened
      onClose={onClose}
      title={t("addPrimitive")}
      closeButtonProps={{ "aria-label": t("cancel") }}
    >
      <form className="asset-form" onSubmit={create}>
        <Input
          size="sm"
          className="asset-name-field"
          label={t("assetName")}
          value={name}
          maxLength={160}
          placeholder={t("shapes." + shape)}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <Select
          size="sm"
          label={t("primitiveShape")}
          value={shape}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
          onChange={(value) => {
            if (value) setShape(value as PrimitiveShape);
          }}
          data={(["box", "sphere", "cylinder", "plane"] as const).map(
            (value) => ({ value, label: t("shapes." + value) }),
          )}
        />
        <ColorInput
          size="sm"
          label={t("materialColor")}
          format="hex"
          value={color}
          onChange={setColor}
        />
        <div className="material-fields">
          <NumberInput
            size="sm"
            label={t("roughness")}
            min={0}
            max={1}
            step={0.05}
            decimalScale={2}
            value={roughness}
            onChange={setRoughness}
          />
          <NumberInput
            size="sm"
            label={t("metalness")}
            min={0}
            max={1}
            step={0.05}
            decimalScale={2}
            value={metalness}
            onChange={setMetalness}
          />
        </div>
        {error && <p role="alert">{t("primitiveError")}</p>}
        <p className="muted">{t("primitiveHint")}</p>
        <div className="library-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            data-tour="primitive-create"
            disabled={store.isPreviewing}
          >
            {t("createPrimitive")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
