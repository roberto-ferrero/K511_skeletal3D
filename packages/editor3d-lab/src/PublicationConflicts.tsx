import { useState } from "react";
import { Button, Modal, Select } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  resolveAssetPublication,
  targetKey,
  type ConflictResolution,
  type EditorCommand,
  type StagedAssetPublication,
} from "@k511/core";
export function PublicationConflicts({
  stage,
  onCancel,
  onPublish,
}: {
  stage: StagedAssetPublication;
  onCancel(): void;
  onPublish(command: EditorCommand): void;
}) {
  const { t } = useTranslation();
  const [choices, setChoices] = useState<Record<string, ConflictResolution>>(
    {},
  );
  const [actions, setActions] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const show = (value: unknown) =>
    value === null ? t("unavailableValue") : JSON.stringify(value);
  return (
    <Modal
      opened
      size="lg"
      title={t("publicationConflicts")}
      onClose={onCancel}
      closeButtonProps={{ "aria-label": t("cancel") }}
      actions={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button
            disabled={stage.conflicts.some((c) => !choices[c.id])}
            onClick={() => {
              try {
                onPublish(
                  resolveAssetPublication(stage, Object.values(choices)),
                );
              } catch (error) {
                setError(String(error));
              }
            }}
          >
            {t("publishResolved")}
          </Button>
        </>
      }
    >
      <p>{t("conflictExplanation")}</p>
      {stage.conflicts.map((conflict, index) => (
        <section
          className="publication-conflict"
          key={conflict.id}
          aria-label={t("conflictNumber", { number: index + 1 })}
        >
          <h3>
            {conflict.ownerLabel} · {conflict.override.propertyPath.join(".")}
          </h3>
          <p className="muted">
            {t("conflictTarget")}:{" "}
            {[
              ...conflict.override.target.occurrenceIds,
              ...("id" in conflict.override.target
                ? [conflict.override.target.id]
                : []),
            ].join(" / ") || t("root")}
          </p>
          <p>
            {t("conflictLocal")}: <code>{show(conflict.override.value)}</code>
          </p>
          <p>
            {t("conflictPrevious")}: {show(conflict.previousValue)} ·{" "}
            {t("conflictNext")}: {show(conflict.nextValue)}
          </p>
          <Select
            label={t("conflictAction", { number: index + 1 })}
            value={actions[conflict.id] ?? null}
            placeholder={t("chooseResolution")}
            allowDeselect={false}
            comboboxProps={{ withinPortal: false }}
            data={[
              { value: "remap", label: t("remapOverride") },
              { value: "discard", label: t("discardOverride") },
            ]}
            onChange={(action) => {
              if (!action) return;
              setActions({ ...actions, [conflict.id]: action });
              setError("");
              const next = { ...choices };
              delete next[conflict.id];
              if (action === "discard")
                next[conflict.id] = {
                  conflictId: conflict.id,
                  action: "discard",
                };
              setChoices(next);
            }}
          />
          {actions[conflict.id] === "remap" && (
            <Select
              label={t("remapTarget", { number: index + 1 })}
              allowDeselect={false}
              comboboxProps={{ withinPortal: false }}
              value={
                choices[conflict.id]?.action === "remap"
                  ? targetKey(
                      (
                        choices[conflict.id] as Extract<
                          ConflictResolution,
                          { action: "remap" }
                        >
                      ).target,
                    )
                  : null
              }
              placeholder={t("chooseTarget")}
              data={conflict.compatibleTargets.map((item) => ({
                value: targetKey(item.target),
                label: item.label,
              }))}
              onChange={(key) => {
                const match = conflict.compatibleTargets.find(
                  (item) => targetKey(item.target) === key,
                );
                if (match)
                  setChoices({
                    ...choices,
                    [conflict.id]: {
                      conflictId: conflict.id,
                      action: "remap",
                      target: match.target,
                    },
                  });
              }}
            />
          )}
        </section>
      ))}
      {error && (
        <p role="alert">
          {t("resolutionFailed")} {error}
        </p>
      )}
    </Modal>
  );
}
