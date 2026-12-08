import { useTranslation } from "react-i18next";
import { ActionIcon, Button, Stack, Tooltip } from "@tmog/react";
import { Icon } from "@tmog/icons";

export const WORK_STATUS_LABEL: Record<string, string> = {
  draft: "Borrador",
  curated: "Curado",
  in_progress: "En progreso",
  done: "Publicado",
};

type UrlRowProps = {
  title: string;
  subtitle: string;
  url: string;
};

function UrlRow({ title, subtitle, url }: UrlRowProps) {
  const { t } = useTranslation("common");
  return (
    <div className="flex items-center gap-2 py-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground leading-tight">
          {title}
        </p>
        <p className="text-xs text-foreground/50 leading-tight">{subtitle}</p>
        <p className="mt-0.5 truncate text-xs text-foreground/40 font-mono">
          {url}
        </p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <ActionIcon
          icon="copy"
          size="xs"
          variant="default"
          aria-label={t("url_panel.copy_url")}
          title={t("url_panel.copy_url")}
          disabled
        />
        <ActionIcon
          icon="external-link"
          size="xs"
          variant="default"
          aria-label={t("url_panel.open_url")}
          title={t("url_panel.open_url")}
          disabled
        />
      </div>
    </div>
  );
}

export type UrlPanelProps = {
  workStatus?: string | null;
  slug?: string | null;
};

export function UrlPanel({ workStatus, slug }: UrlPanelProps) {
  const { t } = useTranslation("common");

  const statusLabel = workStatus
    ? (WORK_STATUS_LABEL[workStatus] ?? workStatus)
    : t("url_panel.status_draft");

  const slugValue = slug ?? "";
  const slugPrefix = t("url_panel.slug_prefix");
  const host = `${slugValue || "mi-proyecto"}${slugPrefix}`;

  const urls = [
    {
      key: "preview",
      title: t("url_panel.url_preview_title"),
      subtitle: t("url_panel.url_preview_subtitle"),
      url: `${host}preview`,
    },
    {
      key: "review",
      title: t("url_panel.url_review_title"),
      subtitle: t("url_panel.url_review_subtitle"),
      url: `${host}review`,
    },
    {
      key: "production",
      title: t("url_panel.url_production_title"),
      subtitle: t("url_panel.url_production_subtitle"),
      url: `${slugValue || "mi-proyecto"}.com`,
    },
  ];

  return (
    <Stack gap="md" data-testid="url-panel">
      {/* Status indicator */}
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block h-2 w-2 rounded-full bg-foreground/30"
          aria-hidden="true"
          data-testid="url-panel-status-dot"
        />
        <span
          className="text-sm text-foreground/70"
          data-testid="url-panel-status-label"
        >
          {statusLabel}
        </span>
      </div>

      {/* Slug field */}
      <div>
        <p className="text-xs font-normal uppercase tracking-widest text-foreground/70 pb-0.5">
          {t("url_panel.slug_label")}
        </p>
        <div className="flex items-center gap-1 rounded-lg border border-primary/30 bg-ground/80 px-3 py-1.5 opacity-50 cursor-not-allowed">
          <span className="text-xs text-foreground/50 shrink-0">
            {slugPrefix}
          </span>
          <input
            type="text"
            value={slugValue}
            readOnly
            disabled
            placeholder={t("url_panel.slug_placeholder")}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-primary/40 pointer-events-none"
            aria-label={t("url_panel.slug_label")}
            data-testid="url-panel-slug-input"
          />
        </div>
      </div>

      {/* URL rows */}
      <div
        className="divide-y divide-foreground/10"
        data-testid="url-panel-url-rows"
      >
        {urls.map((row) => (
          <UrlRow
            key={row.key}
            title={row.title}
            subtitle={row.subtitle}
            url={row.url}
          />
        ))}
      </div>

      {/* Publish CTA */}
      <Tooltip
        label={t("url_panel.publish_wip_tooltip")}
        position="top"
        multiline
        w={260}
      >
        <Button
          fullWidth
          disabled
          leftSection={<Icon name="clock" className="h-4 w-4" />}
          data-testid="url-panel-publish-button"
        >
          {t("url_panel.publish_button")}
        </Button>
      </Tooltip>
    </Stack>
  );
}
