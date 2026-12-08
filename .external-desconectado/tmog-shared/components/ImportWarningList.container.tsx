import { Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import type { ImportWarning } from "@shared/types/pageGraph";

/**
 * Warning codes are the stable half of the contract; `message_key` and
 * `message` are what the server offers when the front has no wording yet.
 * Falling back to the raw code is deliberate — an untranslated code on screen
 * is a bug report, whereas swallowing the warning is silence (#516).
 */
export function translateImportWarning(
  t: TFunction,
  warning: ImportWarning,
): string {
  const key = `import_warning.${warning.code}`;
  const translated = t(key);
  if (translated !== key) {
    return translated;
  }
  return warning.message ?? warning.code;
}

type Props = {
  warnings?: ImportWarning[] | null;
  className?: string;
};

export const ImportWarningList = ({ warnings, className }: Props) => {
  const { t } = useTranslation("game-editor");

  if (!warnings || warnings.length === 0) {
    return null;
  }

  return (
    <Stack gap={2} className={className} role="status">
      {warnings.map((warning, index) => (
        <Text key={`${warning.code}-${index}`} size="xs" c="yellow">
          {translateImportWarning(t, warning)}
        </Text>
      ))}
    </Stack>
  );
};
