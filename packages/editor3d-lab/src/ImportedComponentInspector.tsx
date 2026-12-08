import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Input, NumberInput } from "@tmog/react";
import { PanelHeader } from "@k511/ds";
import { useTranslation } from "react-i18next";
import {
  transformSchema,
  type Transform,
  type ImportedComponentOverride,
} from "@k511/core";
import {
  displayedTransform,
  changeTransformComponent,
  type ImportedComponent,
} from "@k511/three";
import type {
  ComponentAnimationController,
  ComponentAnimationSnapshot,
  ComponentEditMode,
} from "./importedComponentEditing";
const empty: ComponentAnimationSnapshot = { poses: new Map() };
const subscribeEmpty = () => () => {};
export function ImportedComponentInspector({
  component,
  mode,
  onMode,
  controller,
  onBaseChange,
}: {
  component: ImportedComponent | null;
  mode: ComponentEditMode;
  onMode(mode: ComponentEditMode): void;
  controller: ComponentAnimationController | null;
  onBaseChange(patch: Omit<ImportedComponentOverride, "nodePath">): void;
}) {
  const { t } = useTranslation();
  const snapshot = useSyncExternalStore(
    controller?.subscribe ?? subscribeEmpty,
    controller?.getSnapshot ?? (() => empty),
  );
  const [error, setError] = useState("");
  useEffect(() => setError(""), [component?.id, mode]);
  const transform =
    component &&
    (mode === "animation"
      ? (snapshot.poses.get(component.id) ?? component.transform)
      : component.transform);
  const values = transform ? displayedTransform(transform) : null;
  function commit(channel: keyof Transform, axis: number, value: number) {
    if (!component || !transform) return;
    try {
      const next = transformSchema.parse(
        changeTransformComponent(transform, channel, axis, value),
      );
      if (mode === "base") onBaseChange({ transform: next });
      else if (controller) controller.edit(component, channel, next);
      setError("");
    } catch (e) {
      setError(String(e));
      throw e;
    }
  }
  return (
    <section
      className="imported-component-inspector"
      aria-label={t("components.title")}
    >
      <PanelHeader title={t("components.title")} level={3} />
      <div className="panel-body">
        <div
          className="component-mode"
          role="group"
          aria-label={t("components.mode")}
        >
          {(["base", "animation"] as const).map((value) => (
            <Button
              key={value}
              size="xs"
              variant={mode === value ? "primary" : "ghost"}
              aria-pressed={mode === value}
              onClick={() => onMode(value)}
            >
              {t("components." + value)}
            </Button>
          ))}
        </div>
        <p className="muted">
          {t(
            mode === "base"
              ? "components.baseHint"
              : "components.animationHint",
          )}
        </p>
        {!component ? (
          <p>{t("components.select")}</p>
        ) : (
          <>
            <h3 className="instance-name">{component.name}</h3>
            <p className="muted">{t("components.kind." + component.kind)}</p>
            {mode === "animation" && !controller && (
              <p>{t("components.noClip")}</p>
            )}
            <fieldset
              className="animation-transform-fields"
              disabled={mode === "animation" && !controller}
            >
              {(["position", "rotation", "scale"] as const).map((channel) => (
                <fieldset className="component-transform" key={channel}>
                  <legend>
                    {t(channel === "rotation" ? "rotationDegrees" : channel)}
                  </legend>
                  <div className="transform-fields">
                    {["X", "Y", "Z"].map((axis, index) => (
                      <ComponentNumber
                        key={component.id + mode + channel + axis}
                        label={axis}
                        ariaLabel={t(channel) + " " + axis}
                        value={values![channel][index]}
                        onFocus={() => controller?.pause()}
                        onCommit={(value) => commit(channel, index, value)}
                      />
                    ))}
                  </div>
                </fieldset>
              ))}
            </fieldset>
            {mode === "base" && (
              <>
                <Button
                  size="xs"
                  variant="ghost"
                  aria-pressed={component.visible}
                  onClick={() => onBaseChange({ visible: !component.visible })}
                >
                  {t(component.visible ? "hideObject" : "showObject")}
                </Button>
                {component.material && (
                  <ComponentMaterial
                    key={component.id}
                    component={component}
                    onChange={onBaseChange}
                  />
                )}
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
function ComponentNumber({
  label,
  ariaLabel,
  value,
  onFocus,
  onCommit,
}: {
  label: string;
  ariaLabel: string;
  value: number;
  onFocus?(): void;
  onCommit(value: number): void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | number>(value),
    [error, setError] = useState(false);
  const editing = useRef(false),
    dirty = useRef(false),
    current = useRef(value);
  current.current = value;
  useEffect(() => {
    if (!editing.current) setDraft(value);
  }, [value]);
  function finish(cancel = false) {
    if (!editing.current) return;
    editing.current = false;
    try {
      if (!cancel && dirty.current) {
        if (typeof draft !== "number" || !Number.isFinite(draft)) throw Error();
        onCommit(draft);
      }
      setError(false);
    } catch {
      setError(true);
    }
    dirty.current = false;
    setDraft(current.current);
  }
  return (
    <NumberInput
      size="xs"
      label={label}
      aria-label={ariaLabel}
      hideControls
      decimalScale={5}
      value={editing.current ? draft : Math.round(value * 100000) / 100000}
      onFocus={() => {
        editing.current = true;
        setDraft(value);
        onFocus?.();
      }}
      onChange={(value) => {
        editing.current = true;
        dirty.current = true;
        setDraft(value);
      }}
      onBlur={() => finish()}
      error={error ? t("components.invalid") : undefined}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(event.key === "Escape");
          event.currentTarget.blur();
        }
      }}
    />
  );
}
function ComponentMaterial({
  component,
  onChange,
}: {
  component: ImportedComponent;
  onChange(patch: Omit<ImportedComponentOverride, "nodePath">): void;
}) {
  const { t } = useTranslation(),
    material = component.material!;
  const [color, setColor] = useState(material.color);
  useEffect(() => setColor(material.color), [material.color]);
  return (
    <fieldset className="component-material">
      <legend>{t("components.material")}</legend>
      <Input
        label={t("components.color")}
        type="color"
        value={color}
        onChange={(e) => setColor(e.currentTarget.value)}
        onBlur={() => {
          if (color !== material.color)
            onChange({ material: { ...material, color } });
        }}
      />
      <ComponentNumber
        label={t("components.roughness")}
        ariaLabel={t("components.roughness")}
        value={material.roughness ?? 1}
        onCommit={(roughness) => {
          if (roughness < 0 || roughness > 1) throw Error();
          onChange({ material: { ...material, roughness } });
        }}
      />
      <ComponentNumber
        label={t("components.metalness")}
        ariaLabel={t("components.metalness")}
        value={material.metalness ?? 0}
        onCommit={(metalness) => {
          if (metalness < 0 || metalness > 1) throw Error();
          onChange({ material: { ...material, metalness } });
        }}
      />
    </fieldset>
  );
}
