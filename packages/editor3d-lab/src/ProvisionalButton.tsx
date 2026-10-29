import type { ComponentProps } from "react";
import { Button } from "@tmog/react";
import { useTranslation } from "react-i18next";
/** Every lab-only action uses the DS purple accent and an explicit status hint. */
export function ProvisionalButton(props: ComponentProps<typeof Button>) {
  const { t } = useTranslation();
  return (
    <Button
      {...props}
      variant="accent"
      data-provisional="true"
      title={t("provisionalControl")}
      aria-description={t("provisionalControl")}
    />
  );
}
