import { useEffect, useState } from "react";

import { ColorInput, NumberInput, Select } from "@tmog/react";
import { useTranslation } from "react-i18next";
import type { AssetInstance, DocumentStore, MeshAsset } from "@k511/core";

export function MeshElementInspector({
  instance,
  store,
  onPendingChange,
}: {
  instance: AssetInstance;
  store: DocumentStore;
  onPendingChange(value: boolean): void;
}) {
  const { t } = useTranslation();
  const asset = store.document.assets.find(
    (a) => a.id === instance.assetId,
  ) as MeshAsset;
  const [color, setColor] = useState(asset.material.color);
  useEffect(() => setColor(asset.material.color), [asset.material.color]);
  useEffect(() => {
    onPendingChange(color !== asset.material.color);
  }, [color, asset.material.color, onPendingChange]);
  useEffect(() => () => onPendingChange(false), [onPendingChange]);
  function update(next: MeshAsset) {
    store.execute({
      label: "Edit mesh element",
      apply(doc) {
        doc.assets = doc.assets.map((a) => (a.id === next.id ? next : a));
        return doc;
      },
    });
  }
  return (
    <section aria-label={t("animation.elementProperties")}>
      <h3>{t("animation.elementProperties")}</h3>
      {asset.source.type === "primitive" && (
        <Select
          label={t("primitiveShape")}
          value={asset.source.shape}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
          data={["box", "sphere", "cylinder", "plane"].map((value) => ({
            value,
            label: t("shapes." + value),
          }))}
          onChange={(shape) => {
            if (shape && asset.source.type === "primitive")
              update({
                ...asset,
                source: {
                  type: "primitive",
                  shape: shape as typeof asset.source.shape,
                },
              });
          }}
        />
      )}
      <ColorInput
        label={t("materialColor")}
        value={color}
        format="hex"
        onChange={(color) => {
          setColor(color);
          if (/^#[a-fA-F0-9]{6}$/.test(color))
            update({
              ...asset,
              overrideMaterial: true,
              material: { ...asset.material, color },
            });
        }}
      />
      <div className="material-fields">
        {(["roughness", "metalness"] as const).map((key) => (
          <NumberInput
            key={key}
            label={t(key)}
            min={0}
            max={1}
            step={0.05}
            value={asset.material[key] ?? (key === "roughness" ? 0.65 : 0.05)}
            onChange={(value) => {
              if (
                typeof value === "number" &&
                Number.isFinite(value) &&
                value >= 0 &&
                value <= 1
              )
                update({
                  ...asset,
                  overrideMaterial: true,
                  material: { ...asset.material, [key]: value },
                });
            }}
          />
        ))}
      </div>
    </section>
  );
}
