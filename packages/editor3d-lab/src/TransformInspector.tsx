import { useEffect, useMemo, useRef, useState } from "react";
import { Button, NumberInput } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  InstanceTransformGesture,
  setInstanceVisibility,
  type AssetInstance,
  type DocumentStore,
  type Transform,
} from "@k511/core";
import {
  changeTransformComponent,
  displayedTransform,
  supportsGizmo,
  type TransformChannel,
} from "@k511/three";

export function TransformInspector({
  instance,
  store,
  compact = false,
}: {
  instance: AssetInstance;
  store: DocumentStore;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const values = displayedTransform(instance.transform);
  const document = store.document;
  return (
    <section
      className={
        compact ? "transform-inspector item-transform" : "transform-inspector"
      }
      aria-label={t("localTransform")}
      data-tour={compact ? undefined : "transform"}
    >
      <div className="transform-title">
        <h3 className="instance-name">{instance.name}</h3>
        {!compact && (
          <Button
            size="xs"
            variant="ghost"
            icon={instance.visible ? "eye" : "eye-off"}
            disabled={store.isPreviewing}
            aria-pressed={instance.visible}
            onClick={() =>
              store.execute(
                setInstanceVisibility(instance.id, !instance.visible),
              )
            }
          >
            {instance.visible ? t("hideObject") : t("showObject")}
          </Button>
        )}
      </div>
      {!compact && <p className="muted">{t("localTransform")}</p>}
      {!supportsGizmo(document, instance.id) && (
        <p className="transform-warning" role="status">
          {t("scaledParent")}
        </p>
      )}
      {(["position", "rotation", "scale"] as TransformChannel[]).map(
        (channel) => (
          <fieldset key={channel}>
            <legend>
              {t(channel === "rotation" ? "rotationDegrees" : channel)}
            </legend>
            <div className="transform-fields">
              {(["X", "Y", "Z"] as const).map((axis, index) => (
                <TransformField
                  key={axis}
                  store={store}
                  instanceId={instance.id}
                  channel={channel}
                  axis={index}
                  axisLabel={axis}
                  value={values[channel][index]}
                />
              ))}
            </div>
          </fieldset>
        ),
      )}
      {!compact && <p className="muted">{t("transformHint")}</p>}
    </section>
  );
}
function TransformField({
  store,
  instanceId,
  channel,
  axis,
  axisLabel,
  value,
}: {
  store: DocumentStore;
  instanceId: string;
  channel: TransformChannel;
  axis: number;
  axisLabel: string;
  value: number;
}) {
  const { t } = useTranslation();
  const gesture = useMemo(() => new InstanceTransformGesture(store), [store]);
  const [draft, setDraft] = useState<string | number>(value);
  const [error, setError] = useState(false);
  const editing = useRef(false);
  const invalid = useRef(false);
  const baseline = useRef<Transform | null>(null);
  const currentValue = useRef(value);
  currentValue.current = value;
  const round = (number: number) => Math.round(number * 100000) / 100000;
  useEffect(() => {
    if (!editing.current) setDraft(round(value));
  }, [value]);
  useEffect(() => {
    const cancel = () => {
      gesture.cancel();
      editing.current = false;
      invalid.current = false;
      setError(false);
      setDraft(round(currentValue.current));
    };
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      gesture.cancel();
    };
  }, [gesture]);
  // The gesture starts with the first change, not on focus: a focused field
  // alone must not lock the rest of the editor. While a change is pending, a
  // press anywhere else applies it first, so the control under the pointer
  // (disabled during the edit) works again.
  useEffect(() => {
    const applyOnOutsidePress = (event: PointerEvent) => {
      if (!editing.current) return;
      const target = event.target as Node | null;
      if (target && target === document.activeElement) return;
      finish();
    };
    window.addEventListener("pointerdown", applyOnOutsidePress, true);
    return () =>
      window.removeEventListener("pointerdown", applyOnOutsidePress, true);
  });
  function begin() {
    if (editing.current) return;
    if (store.isPreviewing) return;
    baseline.current = store.authoredDocument.instances.find(
      (item) => item.id === instanceId,
    )!.transform;
    gesture.begin(instanceId, "Edit " + channel);
    editing.current = true;
  }
  function finish(cancel = false) {
    if (!editing.current) return;
    const original = baseline.current;
    if (cancel || invalid.current) gesture.cancel();
    else gesture.commit();
    editing.current = false;
    setDraft(
      round(
        cancel || invalid.current
          ? displayedTransform(original!)[channel][axis]
          : currentValue.current,
      ),
    );
    invalid.current = false;
    setError(false);
  }
  return (
    <NumberInput
      size="xs"
      hideControls
      label={axisLabel}
      aria-label={t(channel) + " " + axisLabel}
      value={editing.current ? draft : round(value)}
      decimalScale={5}
      step={channel === "rotation" ? 1 : 0.1}
      onBlur={() => finish()}
      onChange={(next) => {
        begin();
        setDraft(next);
        if (!gesture.active || !baseline.current) return;
        try {
          if (typeof next !== "number" || !Number.isFinite(next))
            throw new Error("Invalid numeric input");
          gesture.preview(
            changeTransformComponent(baseline.current, channel, axis, next),
          );
          invalid.current = false;
          setError(false);
        } catch {
          invalid.current = true;
          setError(true);
        }
      }}
      error={error ? t("invalidValue") : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(true);
          event.currentTarget.blur();
        }
        if (event.key === "Enter") {
          event.preventDefault();
          finish();
          event.currentTarget.blur();
        }
      }}
    />
  );
}
