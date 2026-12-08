import { Alert, Button } from "@tmog/react";
import { useTranslation } from "react-i18next";
import { useAppVersionCheck } from "@shared/hooks/useAppVersionCheck";

export function AppVersionBanner() {
  const updateAvailable = useAppVersionCheck();
  const { t } = useTranslation("common");

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[min(32rem,calc(100%-2rem))] -translate-x-1/2">
      <Alert severity="info" title={t("app_update.title")}>
        <div className="flex flex-col gap-3">
          <span>{t("app_update.body")}</span>
          <Button
            type="button"
            onClick={() => {
              window.location.reload();
            }}
          >
            {t("app_update.reload")}
          </Button>
        </div>
      </Alert>
    </div>
  );
}
