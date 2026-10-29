import { OverrideInspector } from "./OverrideInspector";
import { useEffect, useState, type FormEvent } from "react";
import { Button, ColorInput, Input } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  instanceMaterialColor,
  removeInstance,
  renameInstance,
  setInstanceMaterialColor,
  type AssetInstance,
  type DocumentStore,
} from "@k511/core";

export function InstanceInspector({
  instance,
  store,
  onPendingChange,
}: {
  instance: AssetInstance;
  store: DocumentStore;
  onPendingChange?(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(instance.name);
  const [nameError, setNameError] = useState(false),
    [colorError, setColorError] = useState(false);
  const asset = store.document.assets.find(
    (asset) => asset.id === instance.assetId,
  )!;
  const override = instanceMaterialColor(instance);
  const inheritedColor =
    asset.kind === "mesh" && asset.source.type === "primitive"
      ? asset.material.color
      : "#ffffff";
  const [color, setColor] = useState(override ?? inheritedColor);
  const [overridePending, setOverridePending] = useState(false);
  const pending =
    overridePending ||
    name !== instance.name ||
    color !== (override ?? inheritedColor);
  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    setName(instance.name);
    setNameError(false);
  }, [instance.name]);
  useEffect(() => {
    setColor(override ?? inheritedColor);
    setColorError(false);
  }, [override, inheritedColor]);
  function rename(event: FormEvent) {
    event.preventDefault();
    try {
      store.execute(renameInstance(instance.id, name));
      setNameError(false);
    } catch {
      setNameError(true);
    }
  }
  function applyColor(event: FormEvent) {
    event.preventDefault();
    try {
      store.execute(setInstanceMaterialColor(instance.id, color));
      setColorError(false);
    } catch {
      setColorError(true);
    }
  }
  return (
    <section
      className="instance-inspector"
      aria-label={t("instanceProperties")}
    >
      <h3>{t("instanceProperties")}</h3>
      <form className="asset-form" onSubmit={rename}>
        <Input
          size="sm"
          className="instance-name-field"
          label={t("instanceName")}
          value={name}
          maxLength={160}
          disabled={store.isPreviewing}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setNameError(false);
          }}
          error={nameError ? t("instanceNameError") : undefined}
        />
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          disabled={store.isPreviewing}
        >
          {t("renameInstance")}
        </Button>
      </form>
      {asset.kind === "mesh" && (
        <form className="asset-form" onSubmit={applyColor}>
          <ColorInput
            size="sm"
            label={t("instanceColor")}
            format="hex"
            value={color}
            onChange={setColor}
            disabled={store.isPreviewing}
            error={colorError ? t("colorError") : undefined}
          />
          <p className="muted">
            {override ? t("localColor") : t("inheritedColor")}
          </p>
          {asset.source.type === "resource" && (
            <p className="muted">{t("glbColorHint")}</p>
          )}
          <div className="library-actions">
            <Button type="submit" size="xs" disabled={store.isPreviewing}>
              {t("applyColor")}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={!override || store.isPreviewing}
              onClick={() =>
                store.execute(setInstanceMaterialColor(instance.id, null))
              }
            >
              {t("resetColor")}
            </Button>
          </div>
        </form>
      )}
      {asset.kind === "assembly" && (
        <OverrideInspector
          instance={instance}
          store={store}
          onPendingChange={setOverridePending}
        />
      )}
      {onPendingChange && !overridePending && pending && (
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            setName(instance.name);
            setColor(override ?? inheritedColor);
            setNameError(false);
            setColorError(false);
          }}
        >
          {t("resetChildFields")}
        </Button>
      )}
      {store.document.instances.some(
        (item) => item.parentId === instance.id,
      ) && <p className="muted">{t("removeChildrenHint")}</p>}
      <Button
        size="sm"
        variant="ghost"
        icon="trash-2"
        disabled={store.isPreviewing || Boolean(onPendingChange && pending)}
        onClick={() => store.execute(removeInstance(instance.id))}
      >
        {t("removeInstance")}
      </Button>
    </section>
  );
}
