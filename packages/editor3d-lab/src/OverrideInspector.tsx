import { useEffect, useState, type FormEvent } from "react";
import { Button, ColorInput, NumberInput, Select } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  identityTransform,
  inheritedOverrideValue,
  listOverrideTargets,
  overrideKey,
  propertyPaths,
  setInstanceOverride,
  targetKey,
  type AssetInstance,
  type DocumentStore,
  type EditableProperty,
  type JsonValue,
  type TargetAddress,
  type Transform,
} from "@k511/core";
import { displayedTransform, changeTransformComponent } from "@k511/three";

export function OverrideInspector({
  instance,
  store,
  onPendingChange,
}: {
  instance: AssetInstance;
  store: DocumentStore;
  onPendingChange(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const targets = listOverrideTargets(store.document.assets, instance.assetId);
  const [targetId, setTargetId] = useState("");
  const target =
    targets.find((item) => targetKey(item.target) === targetId) ?? targets[0];
  const [propertyId, setPropertyId] = useState<EditableProperty>("position");
  const property = target?.properties.includes(propertyId)
    ? propertyId
    : target?.properties[0];
  const [pending, setPending] = useState(false);
  useEffect(() => onPendingChange(pending), [pending, onPendingChange]);
  if (!target || !property) return null;
  const inherited = inheritedOverrideValue(
    store.document.assets,
    instance.assetId,
    target.target,
    property,
  );
  const local = instance.overrides.find(
    (item) =>
      overrideKey(item) ===
      overrideKey({
        target: target.target,
        propertyPath: [...propertyPaths[property]],
      }),
  );
  return (
    <section className="override-inspector" aria-label={t("linkedProperties")}>
      <h3>{t("linkedProperties")}</h3>
      <p className="muted">{t("overrideHint")}</p>
      <Select
        label={t("overrideTarget")}
        value={targetKey(target.target)}
        disabled={pending || store.isPreviewing}
        allowDeselect={false}
        comboboxProps={{ withinPortal: false }}
        data={targets.map((item) => ({
          value: targetKey(item.target),
          label:
            item.label +
            " · " +
            t(
              item.target.kind === "node"
                ? "targetTransform"
                : "targetMaterial",
            ),
        }))}
        onChange={(id) => id && setTargetId(id)}
      />
      <Select
        label={t("overrideProperty")}
        value={property}
        disabled={pending || store.isPreviewing}
        allowDeselect={false}
        comboboxProps={{ withinPortal: false }}
        data={target.properties.map((key) => ({
          value: key,
          label: t("overrideProperties." + key),
        }))}
        onChange={(key) => key && setPropertyId(key as EditableProperty)}
      />
      <PropertyField
        key={JSON.stringify([
          instance.id,
          target.target,
          property,
          inherited,
          local,
        ])}
        instance={instance}
        store={store}
        target={target.target}
        property={property}
        inherited={inherited}
        local={local?.value}
        onPendingChange={setPending}
      />
    </section>
  );
}
function PropertyField({
  instance,
  store,
  target,
  property,
  inherited,
  local,
  onPendingChange,
}: {
  instance: AssetInstance;
  store: DocumentStore;
  target: TargetAddress;
  property: EditableProperty;
  inherited: JsonValue;
  local: JsonValue | undefined;
  onPendingChange(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const fallback =
    property === "color" ? "#ffffff" : property === "metalness" ? 0.05 : 0.65;
  const initial = local ?? inherited ?? fallback;
  const [value, setValue] = useState<JsonValue>(initial);
  const [error, setError] = useState("");
  const pending = JSON.stringify(value) !== JSON.stringify(initial);
  useEffect(() => {
    onPendingChange(pending);
    return () => onPendingChange(false);
  }, [pending, onPendingChange]);
  function apply(event: FormEvent) {
    event.preventDefault();
    try {
      store.execute(
        setInstanceOverride(
          instance.id,
          target,
          [...propertyPaths[property]],
          value,
        ),
      );
      setError("");
    } catch (error) {
      setError(String(error));
    }
  }
  const transformProperty =
    property === "position" || property === "rotation" || property === "scale"
      ? property
      : null;
  const transform: Transform = {
    ...identityTransform(),
    ...(transformProperty ? { [transformProperty]: value } : {}),
  };
  const display = (input: JsonValue) =>
    property === "rotation" && Array.isArray(input)
      ? displayedTransform({
          ...identityTransform(),
          rotation: input as Transform["rotation"],
        })
          .rotation.map((n) => Math.round(n * 1000) / 1000)
          .join(", ") + "°"
      : input === null
        ? t("originalMaterial")
        : Array.isArray(input)
          ? input
              .map((n) =>
                typeof n === "number" ? Math.round(n * 1000) / 1000 : n,
              )
              .join(", ")
          : typeof input === "boolean"
            ? t(input ? "shown" : "hidden")
            : String(input);
  return (
    <form className="asset-form" onSubmit={apply}>
      <p role="status">
        {t(local === undefined ? "inheritedValue" : "localValue")}
      </p>
      <p className="muted">
        {t("assetValue")}: {display(inherited)}
      </p>
      {transformProperty ? (
        <div className="material-fields">
          {displayedTransform(transform)[transformProperty].map((n, index) => (
            <NumberInput
              key={index}
              label={
                ["X", "Y", "Z"][index] + (property === "rotation" ? " (°)" : "")
              }
              aria-label={
                t("localField") +
                " " +
                t("overrideProperties." + property) +
                " " +
                ["X", "Y", "Z"][index] +
                (property === "rotation" ? " (°)" : "")
              }
              value={n}
              decimalScale={4}
              step={property === "rotation" ? 5 : 0.1}
              disabled={store.isPreviewing}
              onChange={(next) =>
                typeof next === "number" &&
                setValue(
                  changeTransformComponent(
                    transform,
                    transformProperty,
                    index,
                    next,
                  )[transformProperty],
                )
              }
            />
          ))}
        </div>
      ) : property === "visible" ? (
        <Select
          label={t("overrideValue")}
          value={String(value)}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
          data={[
            { value: "true", label: t("shown") },
            { value: "false", label: t("hidden") },
          ]}
          onChange={(next) => next && setValue(next === "true")}
          disabled={store.isPreviewing}
        />
      ) : property === "color" ? (
        <ColorInput
          label={t("overrideValue")}
          format="hex"
          value={String(value)}
          onChange={setValue}
          disabled={store.isPreviewing}
        />
      ) : (
        <NumberInput
          label={t("overrideValue")}
          value={value as number | string}
          onChange={setValue}
          min={0}
          max={1}
          step={0.05}
          disabled={store.isPreviewing}
        />
      )}
      <div className="library-actions">
        <Button type="submit" size="xs" disabled={store.isPreviewing}>
          {t("applyOverride")}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={store.isPreviewing || (local === undefined && !pending)}
          onClick={() => {
            try {
              if (local !== undefined)
                store.execute(
                  setInstanceOverride(
                    instance.id,
                    target,
                    [...propertyPaths[property]],
                    undefined,
                  ),
                );
              setValue(inherited ?? fallback);
              setError("");
            } catch (error) {
              setError(String(error));
            }
          }}
        >
          {t("resetToAsset")}
        </Button>
      </div>
      {pending && (
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={() => {
            setValue(initial);
            setError("");
          }}
        >
          {t("cancelPropertyEdit")}
        </Button>
      )}
      {error && (
        <p role="alert">
          {t("invalidOverride")} {error}
        </p>
      )}
    </form>
  );
}
