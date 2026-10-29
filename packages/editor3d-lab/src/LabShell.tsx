import { useMemo } from "react";
import { PanelHeader } from "@k511/ds";
import { Icon } from "@tmog/icons";
import { useTranslation } from "react-i18next";
import type { DocumentStore, ResourceRepository } from "@k511/core";
import { Workspace } from "./Workspace";
import { createDemoSnapshot } from "./timelineDemo";
import { PlayerPanel } from "./TimelineDemoPanel";
export function LabShell({
  store,
  resources,
}: {
  store: DocumentStore;
  resources: ResourceRepository;
}) {
  const { t } = useTranslation();
  const snapshot = useMemo(createDemoSnapshot, []);
  return (
    <main className="lab" aria-label={t("title")}>
      <Workspace store={store} resources={resources} />
      <section className="lab-timeline">
        <PanelHeader
          title={
            <>
              <Icon name="clapperboard" className="icon icon-18" />
              {t("playback")}
            </>
          }
        >
          <span className="provisional-label">{t("provisional")}</span>
        </PanelHeader>
        <div className="panel-body timeline-body">
          <p className="muted">{t("playbackHint")}</p>
          <div className="player-grid">
            <PlayerPanel id="probe-a" label={t("probeA")} snapshot={snapshot} />
            <PlayerPanel id="probe-b" label={t("probeB")} snapshot={snapshot} />
          </div>
        </div>
      </section>
      <footer className="lab-status">
        <span>
          <span className="status-dot" />
          {t("session")}
        </span>
        <span>{t("transient")}</span>
      </footer>
    </main>
  );
}
