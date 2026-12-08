import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { IDockviewPanelProps } from "dockview-react";
import type { Timeline411HtmlView } from "@features/timeline/view/htmlView";
import { Alert, Button, Text, ToolbarButton, Tooltip } from "@tmog/react";
import { useTranslation } from "react-i18next";
import { useGameEditorStore } from "@stores/useGameEditorStore";

import { useTimelineSession } from "./timelineContext";
import { activeBlockIds, type TimelineLevel } from "./TimelineLevel";

export function TimelinePanel({ api }: IDockviewPanelProps) {
  const { t } = useTranslation("game-editor");
  const session = useTimelineSession();
  useSyncExternalStore(session.subscribe, session.getRevision);
  const graph = useGameEditorStore((state) => state.graph);
  const projectId = useGameEditorStore((state) => state.graph?.id);
  const pageId = useGameEditorStore((state) => state.graph?.page_client_id);
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<Timeline411HtmlView | undefined>(undefined);
  const translate = useRef(t);
  translate.current = t;
  const [actionSlots] = useState(() => ({
    save: document.createElement("div"),
    add: document.createElement("div"),
  }));
  const [unsupported, setUnsupported] = useState<string[]>([]);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    const container = host.current;
    if (!projectId || !pageId || !container) return;
    let cancelled = false;
    let view: Timeline411HtmlView | undefined;
    let currentLevel: TimelineLevel | undefined;
    let unregisterEditCanceller: (() => void) | undefined;
    setStatus("loading");
    setUnsupported([]);

    const syncVisibility = () => {
      if (!view || !currentLevel) return;
      currentLevel.setVisible(api.isVisible);
      if (api.isVisible) {
        view.mount(container);
      } else {
        view.unmount();
      }
    };
    const visibilitySubscription = api.onDidVisibilityChange(syncVisibility);

    // Load the HTML/SVG editor only when its panel is first rendered.
    void Promise.all([
      import("@features/timeline/view/htmlView"),
      session.ensureLoaded(projectId, pageId),
    ])
      .then(([{ Timeline411HtmlView }]) => {
        if (cancelled) return;
        if (session.getPersistence(projectId, pageId).status !== "ready") {
          setStatus("error");
          return;
        }
        currentLevel = session.getLevel(projectId, pageId);
        session.syncGraph(useGameEditorStore.getState().graph);
        const current = currentLevel;
        view = new Timeline411HtmlView(current.timeline, pageId, {
          toolbarActions: actionSlots.save,
          objectListFooter: actionSlots.add,
          getObjectLabel: (id) => {
            const binding = current.bindings.get(id);
            if (!binding) return undefined;
            if (binding.status === "missing")
              return translate.current("timeline.missing_object", {
                name: binding.name,
              });
            if (binding.status === "unsupported")
              return translate.current("timeline.unsupported_object", {
                name: binding.name,
              });
            return binding.name;
          },
        });
        viewRef.current = view;
        unregisterEditCanceller = session.registerViewEditCanceller(() =>
          view?.cancelEditing(),
        );
        syncVisibility();
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        view?.dispose();
        view = undefined;
        viewRef.current = undefined;
        currentLevel?.setVisible(false);
        setStatus("error");
      });

    return () => {
      cancelled = true;
      unregisterEditCanceller?.();
      visibilitySubscription.dispose();
      view?.dispose();
      viewRef.current = undefined;
      currentLevel?.setVisible(false);
    };
  }, [api, session, projectId, pageId, loadAttempt, actionSlots]);

  useEffect(() => {
    viewRef.current?.refreshLabels();
  }, [graph, t]);

  const activeIds = graph ? activeBlockIds(graph) : new Set<string>();
  const selectedIds = new Set(graph?.multiselected_block_client_ids);
  if (graph?.selected_block_client_id)
    selectedIds.add(graph.selected_block_client_id);
  const selectedNames = [...selectedIds].flatMap((id) => {
    const block = graph?.blocks.get(id);
    return activeIds.has(id) && block?.type === "object3d" && !block.deleted
      ? [block.name]
      : [];
  });
  const canAdd = selectedNames.length > 0;
  const addLabel = canAdd
    ? t("timeline.add_named_selection", { name: selectedNames.join(", ") })
    : t("timeline.add_selection");
  const persistence =
    projectId && pageId ? session.getPersistence(projectId, pageId) : undefined;
  const saveLabel = t(
    persistence?.saving ? "timeline.saving" : "timeline.save",
  );
  const saveStatus = t(
    persistence?.saving
      ? "timeline.saving"
      : persistence?.dirty
        ? "timeline.unsaved"
        : "timeline.saved",
  );

  return (
    <div
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden"
      onKeyDown={(event) => event.stopPropagation()}
    >
      {status === "ready" && (
        <>
          {createPortal(
            <Tooltip
              label={`${saveLabel} · ${saveStatus}. ${t("timeline.session_notice")}`}
              multiline
              w={280}
              events={{ hover: true, focus: true, touch: false }}
            >
              <span className="inline-flex">
                <ToolbarButton
                  icon={persistence?.saving ? "loader-circle" : "save"}
                  aria-label={saveLabel}
                  aria-pressed={undefined}
                  aria-busy={persistence?.saving}
                  className="k411-timeline-toolbar__button k411-timeline-action k411-timeline-action--save"
                  disabled={!persistence?.dirty || persistence.saving}
                  onClick={() => {
                    if (projectId && pageId)
                      void session.save(projectId, pageId);
                  }}
                />
              </span>
            </Tooltip>,
            actionSlots.save,
          )}
          {createPortal(
            <Tooltip
              label={`${addLabel}. ${t("timeline.empty")}`}
              multiline
              w={280}
              events={{ hover: true, focus: true, touch: false }}
            >
              <span className="inline-flex min-w-0 max-w-full">
                <Button
                  appearance="plain"
                  aria-label={addLabel}
                  className="k411-timeline-toolbar__button k411-timeline-add-selection"
                  disabled={!canAdd}
                  onClick={() => {
                    if (graph) {
                      setUnsupported(session.addSelection(graph));
                      viewRef.current?.refreshLabels();
                    }
                  }}
                >
                  {addLabel}
                </Button>
              </span>
            </Tooltip>,
            actionSlots.add,
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {saveStatus}
          </span>
        </>
      )}
      {unsupported.length > 0 && (
        <div className="shrink-0 px-2 pb-1">
          <Alert severity="warning">
            {t("timeline.unsupported_selection", {
              names: unsupported.join(", "),
            })}
          </Alert>
        </div>
      )}
      {projectId && !pageId ? (
        <Text role="status">{t("timeline.no_page")}</Text>
      ) : status === "loading" ? (
        <Text role="status">{t("timeline.loading")}</Text>
      ) : null}
      {pageId && status === "error" && (
        <Alert severity="error" role="alert">
          {t(
            persistence?.error
              ? `timeline.persistence_error_${persistence.error}`
              : "timeline.error",
          )}
          <Button
            size="sm"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            {t("timeline.retry")}
          </Button>
        </Alert>
      )}
      {status === "ready" && persistence?.error && (
        <Alert severity="error" role="alert">
          {t(`timeline.persistence_error_${persistence.error}`)}
        </Alert>
      )}
      <div ref={host} className="min-h-0 min-w-0 flex-1" />
    </div>
  );
}
