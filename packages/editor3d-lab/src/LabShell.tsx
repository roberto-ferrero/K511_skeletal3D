import { useTranslation } from "react-i18next";
import type { DocumentStore, ResourceRepository } from "@k511/core";
import { Workspace } from "./Workspace";
export function LabShell({
  store,
  resources,
}: {
  store: DocumentStore;
  resources: ResourceRepository;
}) {
  const { t } = useTranslation();

  return (
    <main className="lab" aria-label={t("title")}>
      <Workspace store={store} resources={resources} />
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
