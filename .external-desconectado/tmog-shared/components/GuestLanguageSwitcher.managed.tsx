import { memo } from "react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@tmog/react";

import {
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  resolveSupportedLanguage,
} from "../../i18n/config";

/** Language codes are shown verbatim ("ES", "EN") — they are not translated. */
const LANGUAGE_ITEMS = SUPPORTED_LANGUAGES.map((value) => ({
  value,
  label: value.toUpperCase(),
}));

/**
 * Language selector for the logged-out pages. Writes through
 * `i18n.changeLanguage`, which the browser language detector caches in
 * `localStorage.i18nextLng`, so the choice survives navigation and reloads.
 * There is no user yet, so nothing is persisted server-side.
 */
function GuestLanguageSwitcherImpl() {
  const { t, i18n } = useTranslation("common");
  const current = resolveSupportedLanguage(
    i18n.resolvedLanguage ?? i18n.language,
  );

  return (
    <SegmentedControl
      data={LANGUAGE_ITEMS}
      value={current}
      onChange={(value) => {
        if (!isSupportedLanguage(value)) return;
        void i18n.changeLanguage(value);
      }}
      size="sm"
      variant="secondary"
      aria-label={t("language_switcher")}
    />
  );
}

export const GuestLanguageSwitcher = memo(GuestLanguageSwitcherImpl);
