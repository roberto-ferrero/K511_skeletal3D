import { useEffect, useState } from "react";
import { Button, Checkbox, NumberInput, Select } from "@tmog/react";
import { HierarchyTree, PanelHeader } from "@k511/ds";
import { useTranslation } from "react-i18next";
import {
  midPathPoint,
  movePathHandle,
  nextPathPoint,
  smoothPathHandles,
  type PathAsset,
  type PathPoint,
} from "@k511/core";
import type { PathSelection } from "@k511/three";

type Vec3 = [number, number, number];
const newId = () => "point-" + crypto.randomUUID();

/**
 * Edits an open path asset: its points (add after, insert before, delete),
 * whether it closes into a loop, and the selected point's position, handles,
 * kind and tilt. The viewport moves the same point or handle with the gizmo.
 */
export function PathInspector({
  asset,
  selection,
  onSelect,
  onChange,
  onPendingChange,
}: {
  asset: PathAsset;
  selection: PathSelection | null;
  onSelect(selection: PathSelection | null): void;
  onChange(asset: PathAsset): void;
  onPendingChange(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const index = asset.points.findIndex((p) => p.id === selection?.pointId);
  const point = index >= 0 ? asset.points[index] : null;
  const label = (i: number) => t("path.point", { n: i + 1 });
  function update(points: PathPoint[], selected?: string) {
    onChange({ ...asset, points });
    if (selected) onSelect({ pointId: selected, part: "point" });
  }
  function addAfter() {
    const at = index >= 0 ? index : asset.points.length - 1;
    const created =
      at < asset.points.length - 1 || asset.closed
        ? midPathPoint(asset, at, newId())
        : nextPathPoint(asset.points, at, newId());
    const points = [...asset.points];
    points.splice(at + 1, 0, created);
    update(points, created.id);
  }
  function insertBefore() {
    if (index < 0) return;
    const created =
      index > 0
        ? midPathPoint(asset, index - 1, newId())
        : asset.closed
          ? midPathPoint(asset, asset.points.length - 1, newId())
          : {
              ...nextPathPoint(
                [...asset.points].reverse(),
                asset.points.length - 1,
                newId(),
              ),
            };
    // Going backwards from the first point, its handles point the other way.
    const fixed =
      index === 0 && !asset.closed
        ? { ...created, in: created.out, out: created.in }
        : created;
    const points = [...asset.points];
    points.splice(index, 0, fixed);
    update(points, fixed.id);
  }
  function remove() {
    if (!point || asset.points.length < 2) return;
    const points = asset.points.filter((p) => p.id !== point.id);
    update(points, points[Math.max(0, index - 1)].id);
  }
  return (
    <section className="path-inspector" aria-label={t("path.title")}>
      <PanelHeader title={t("path.title")} />
      <p className="muted">{t("path.hint")}</p>
      <Checkbox
        data-tour="path-closed"
        label={t("path.closed")}
        checked={asset.closed}
        disabled={asset.points.length < 3 && !asset.closed}
        onChange={(event) =>
          onChange({ ...asset, closed: event.currentTarget.checked })
        }
      />
      <div data-tour="path-points">
        <HierarchyTree
          ariaLabel={t("path.points")}
          emptyLabel=""
          nodes={asset.points.map((p, i) => ({
            id: p.id,
            label: label(i),
            icon: "circle-dot",
            description: t(p.mode === "smooth" ? "path.smooth" : "path.corner"),
          }))}
          selectedId={point?.id ?? null}
          onSelect={(id) => onSelect({ pointId: id, part: "point" })}
        />
      </div>
      <div className="rig-actions">
        <Button size="xs" data-tour="path-add" onClick={addAfter}>
          {t("path.add")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          data-tour="path-insert"
          disabled={!point}
          onClick={insertBefore}
        >
          {t("path.insert")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          data-tour="path-delete"
          disabled={!point || asset.points.length < 2}
          onClick={remove}
        >
          {t("path.delete")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          data-tour="path-smooth"
          title={t("path.smoothAllHint")}
          disabled={asset.points.length < 2}
          onClick={() => onChange(smoothPathHandles(asset))}
        >
          {t("path.smoothAll")}
        </Button>
      </div>
      {point && (
        <PointForm
          key={point.id + JSON.stringify(point)}
          title={label(index)}
          point={point}
          part={selection?.part ?? "point"}
          onPart={(part) => onSelect({ pointId: point.id, part })}
          onPendingChange={onPendingChange}
          onApply={(next) =>
            update(asset.points.map((p) => (p.id === next.id ? next : p)))
          }
        />
      )}
    </section>
  );
}

function PointForm({
  title,
  point,
  part,
  onPart,
  onApply,
  onPendingChange,
}: {
  title: string;
  point: PathPoint;
  part: PathSelection["part"];
  onPart(part: PathSelection["part"]): void;
  onApply(point: PathPoint): void;
  onPendingChange(pending: boolean): void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(point);
  const dirty = JSON.stringify(draft) !== JSON.stringify(point);
  useEffect(() => {
    onPendingChange(dirty);
    return () => onPendingChange(false);
  }, [dirty, onPendingChange]);
  const valid =
    [...draft.position, ...draft.in, ...draft.out].every(Number.isFinite) &&
    Number.isFinite(draft.tilt);
  const vector = (
    key: "position" | "in" | "out",
    label: string,
    tour: string,
  ) => (
    <fieldset>
      <legend>
        <button
          type="button"
          className="path-part"
          aria-pressed={part === (key === "position" ? "point" : key)}
          onClick={() => onPart(key === "position" ? "point" : key)}
        >
          {label}
        </button>
      </legend>
      <div className="rig-vector">
        {["X", "Y", "Z"].map((axis, i) => (
          <NumberInput
            key={axis}
            label={axis}
            aria-label={label + " " + axis}
            data-tour={tour + "-" + axis.toLowerCase()}
            value={Number.isFinite(draft[key][i]) ? draft[key][i] : ""}
            decimalScale={4}
            step={0.1}
            hideControls
            onChange={(n) => {
              const value = [...draft[key]] as Vec3;
              value[i] = typeof n === "number" ? n : NaN;
              setDraft(
                key === "position" || !value.every(Number.isFinite)
                  ? { ...draft, [key]: value }
                  : movePathHandle(draft, key, value),
              );
            }}
          />
        ))}
      </div>
    </fieldset>
  );
  return (
    <form
      className="rig-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply(draft);
      }}
    >
      <h4>{title}</h4>
      {vector("position", t("path.position"), "path-position")}
      {vector("in", t("path.handleIn"), "path-in")}
      {vector("out", t("path.handleOut"), "path-out")}
      <Select
        data-tour="path-mode"
        label={t("path.mode")}
        data={[
          { value: "smooth", label: t("path.smooth") },
          { value: "corner", label: t("path.corner") },
        ]}
        value={draft.mode}
        allowDeselect={false}
        comboboxProps={{ withinPortal: false }}
        onChange={(mode) => {
          const next = { ...draft, mode: mode as PathPoint["mode"] };
          // Turning smooth lines the in handle up with the out one.
          setDraft(
            mode === "smooth" ? movePathHandle(next, "out", next.out) : next,
          );
        }}
      />
      <NumberInput
        data-tour="path-tilt"
        label={t("path.tilt")}
        value={Number.isFinite(draft.tilt) ? draft.tilt : ""}
        decimalScale={2}
        step={5}
        onChange={(n) =>
          setDraft({ ...draft, tilt: typeof n === "number" ? n : NaN })
        }
      />
      <div className="rig-actions">
        <Button
          size="xs"
          type="submit"
          data-tour="path-apply"
          disabled={!dirty || !valid}
        >
          {t("path.apply")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!dirty}
          onClick={() => setDraft(point)}
        >
          {t("path.reset")}
        </Button>
      </div>
    </form>
  );
}
