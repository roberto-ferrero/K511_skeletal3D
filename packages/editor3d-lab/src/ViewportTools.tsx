import { useId, useState } from "react";
import { Button } from "@tmog/react";
import { Icon } from "@tmog/icons";
import { OrientationGizmo, PanelHeader } from "@k511/ds";
import { useTranslation } from "react-i18next";
import type { DocumentStore } from "@k511/core";
import type { NavigationState, SceneViewport, ViewAxis } from "@k511/three";
import { TransformInspector } from "./TransformInspector";
import "./viewport-tools.css";
export function ViewportTools({
  store,
  selectedId,
  viewport,
  navigation,
  transformDisabled,
}: {
  store: DocumentStore;
  selectedId: string | null;
  viewport: SceneViewport | null;
  navigation: NavigationState | null;
  transformDisabled?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const selected = store.document.instances.find((i) => i.id === selectedId);
  const projection = navigation?.projection ?? "perspective";
  const switchLabel = t(
    projection === "perspective" ? "useOrthographic" : "usePerspective",
  );
  const disabled = !viewport || store.isPreviewing;
  return (
    <div
      className={"viewport-overlay" + (open ? " item-open" : "")}
      onDoubleClick={(event) => event.stopPropagation()}
      onDragOver={(event) => event.stopPropagation()}
      onDrop={(event) => event.stopPropagation()}
    >
      <div className="viewport-view-controls" data-tour="view-orientation">
        <OrientationGizmo
          label={t("viewOrientation")}
          disabled={disabled}
          axes={(navigation?.axes ?? []).map((axis) => ({
            ...axis,
            label: axis.id.replace("-", ""),
            accessibleLabel: t("lookAlongAxis", { axis: axis.id }),
            positive: !axis.id.startsWith("-"),
            color: { X: "#ff3653", Y: "#8bd445", Z: "#2c8fff" }[
              axis.id.replace("-", "") as "X" | "Y" | "Z"
            ],
          }))}
          onActivate={(axis) => viewport?.alignView(axis as ViewAxis)}
        />
        <Button
          className="projection-toggle"
          appearance="plain"
          size="xs"
          disabled={disabled}
          title={
            t(
              projection === "perspective"
                ? "perspectiveView"
                : "orthographicView",
            ) +
            " · " +
            switchLabel
          }
          aria-label={switchLabel}
          aria-pressed={projection === "orthographic"}
          onClick={() =>
            viewport?.setProjection(
              projection === "perspective" ? "orthographic" : "perspective",
            )
          }
        >
          <Icon
            name={projection === "perspective" ? "box" : "grid-2x2"}
            className="icon-16"
          />
        </Button>
      </div>
      <div className="viewport-item-area">
        {open && (
          <section
            className="viewport-item"
            id={panelId}
            aria-label={t("viewportItem")}
          >
            <PanelHeader title={t("viewportItem")} level={3} />
            <div className="viewport-item-body">
              {selected ? (
                <fieldset
                  className="animation-transform-fields"
                  disabled={transformDisabled}
                >
                  <TransformInspector
                    key={selected.id}
                    instance={selected}
                    store={store}
                    compact
                  />
                </fieldset>
              ) : (
                <p className="muted">{t("noSelection")}</p>
              )}
            </div>
          </section>
        )}
        <Button
          className="viewport-item-tab"
          appearance="plain"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen((v) => !v)}
        >
          {t("viewportItem")}
        </Button>
      </div>
    </div>
  );
}
