import { useEffect, type ReactNode } from "react";
import { Button } from "@tmog/react";
import { Icon } from "@tmog/icons";
import { useTranslation } from "react-i18next";
import { ProvisionalButton } from "./ProvisionalButton";
import { TutorialMenu } from "./tutorial/TutorialLayer";
export function LabHeader({
  onLoadExample,
  children,
}: {
  onLoadExample?: () => void;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage ?? "en";
  }, [i18n.resolvedLanguage]);
  return (
    <header className="lab-header">
      <div className="lab-brand">
        <Icon name="box" className="icon icon-26" />
        <div>
          <h1>{t("title")}</h1>
          <p>{t("subtitle")}</p>
        </div>
        {onLoadExample && (
          <ProvisionalButton size="xs" onClick={onLoadExample}>
            {t("loadExample")}
          </ProvisionalButton>
        )}
        <span className="phase-tag">{t("phase")}</span>
      </div>
      <div className="lab-header-actions">
        <TutorialMenu />
        {children}
        <Button
          variant="ghost"
          size="sm"
          aria-label={t("language")}
          onClick={() =>
            void i18n.changeLanguage(i18n.language === "en" ? "es" : "en")
          }
        >
          {t("language")}
        </Button>
      </div>
    </header>
  );
}
