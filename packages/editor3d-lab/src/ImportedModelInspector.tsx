import { PanelHeader } from "@k511/ds";
import type { ImportedModelInfo } from "@k511/core";
import { useTranslation } from "react-i18next";
export function ImportedModelInspector({
  info,
  editing = false,
}: {
  info: ImportedModelInfo;
  editing?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <section className="rig-panel" aria-label={t("imported.title")}>
      <PanelHeader title={t("imported.title")} level={3} />
      <div className="rig-body">
        <p>
          {t(info.boneCount ? "imported.skeleton" : "imported.noSkeleton", {
            count: info.boneCount,
          })}
        </p>
        <p className="muted">
          {t(editing ? "animation.hint" : "animation.enterAsset")}
        </p>
      </div>
    </section>
  );
}
