import { Button } from "@tmog/react";
import { Icon } from "@tmog/icons";
import { PanelHeader } from "@k511/ds";
import { useTranslation } from "react-i18next";
import {
  assetClipOptions,
  type AssemblyAsset,
  type EventRule,
} from "@k511/core";

/**
 * "When this happens, do that" for one asset. Every copy of the asset in the
 * scene reacts on its own. Rules run only while the scene is being tested.
 */
export function EventRules({
  asset,
  disabled,
  onChange,
}: {
  asset: AssemblyAsset;
  disabled: boolean;
  onChange(rules: EventRule[]): void;
}) {
  const { t } = useTranslation();
  const clips = assetClipOptions(asset);
  // Only the rule kinds this editor can run are listed and editable.
  const supported = (rule: EventRule) =>
    (rule.source.type === "click" || rule.source.type === "complete") &&
    (rule.action.type === "play" || rule.action.type === "stop");
  const update = (id: string, next: EventRule) =>
    onChange(asset.rules.map((rule) => (rule.id === id ? next : rule)));
  return (
    <section
      className="rig-panel"
      aria-label={t("events.title")}
      data-tour="event-rules"
    >
      <PanelHeader title={t("events.title")} level={3} />
      <div className="rig-body event-rules">
        {asset.rules.filter(supported).map((rule) => (
          <div key={rule.id} className="event-rule">
            <span>{t("events.when")}</span>
            <select
              aria-label={t("events.source")}
              disabled={disabled}
              value={
                rule.source.type === "complete"
                  ? "complete:" + rule.source.clipId
                  : "click"
              }
              onChange={(event) => {
                const value = event.currentTarget.value;
                update(rule.id, {
                  ...rule,
                  source:
                    value === "click"
                      ? { type: "click" }
                      : { type: "complete", clipId: value.slice(9) },
                });
              }}
            >
              <option value="click">{t("events.click")}</option>
              {clips.map((clip) => (
                <option key={clip.id} value={"complete:" + clip.id}>
                  {t("events.complete", { name: clip.name })}
                </option>
              ))}
            </select>
            <span>{t("events.then")}</span>
            <select
              aria-label={t("events.action")}
              disabled={disabled}
              value={
                rule.action.type === "play"
                  ? "play:" + rule.action.clipId
                  : "stop"
              }
              onChange={(event) => {
                const value = event.currentTarget.value;
                update(rule.id, {
                  ...rule,
                  action:
                    value === "stop"
                      ? { type: "stop", occurrenceIds: [] }
                      : {
                          type: "play",
                          occurrenceIds: [],
                          clipId: value.slice(5),
                          policy: "replace",
                        },
                });
              }}
            >
              {clips.map((clip) => (
                <option key={clip.id} value={"play:" + clip.id}>
                  {t("events.play", { name: clip.name })}
                </option>
              ))}
              <option value="stop">{t("events.stop")}</option>
            </select>
            <Button
              size="xs"
              variant="ghost"
              disabled={disabled}
              aria-label={t("events.remove")}
              title={t("events.remove")}
              onClick={() =>
                onChange(asset.rules.filter((item) => item.id !== rule.id))
              }
            >
              <Icon name="trash-2" className="icon icon-16" />
            </Button>
          </div>
        ))}
        <Button
          size="xs"
          data-tour="event-add"
          disabled={disabled || !clips.length}
          onClick={() =>
            onChange([
              ...asset.rules,
              {
                id: "rule-" + crypto.randomUUID(),
                source: { type: "click" },
                action: {
                  type: "play",
                  occurrenceIds: [],
                  clipId: clips[0]!.id,
                  policy: "replace",
                },
              },
            ])
          }
        >
          {t("events.add")}
        </Button>
        <p className="muted">
          {t(clips.length ? "events.hint" : "events.needsClip")}
        </p>
      </div>
    </section>
  );
}
