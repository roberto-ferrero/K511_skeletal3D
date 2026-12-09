import { useRef, useState } from "react";
import { Button } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  packProject,
  unpackProject,
  type DocumentStore,
  type ResourceRepository,
} from "@k511/core";

/** Save the whole project to one file and open it again later. */
export function ProjectFile({
  store,
  resources,
  disabled,
  onOpened,
}: {
  store: DocumentStore;
  resources: ResourceRepository;
  disabled: boolean;
  onOpened(): void;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(
    null,
  );
  const fail = (error: unknown) => {
    const key = error instanceof Error ? error.message : "";
    setStatus({
      error: true,
      text: key.startsWith("project.")
        ? t("projectFile." + key.slice(8))
        : t("projectFile.invalidFile"),
    });
  };
  async function save() {
    try {
      const document = store.authoredDocument;
      const entries = [];
      for (const record of document.resources) {
        const entry = await resources.get(record.id);
        if (!entry) throw new Error("project.missingResource");
        entries.push(entry);
      }
      const url = URL.createObjectURL(
        new Blob([packProject(document, entries)], {
          type: "application/json",
        }),
      );
      const link = window.document.createElement("a");
      link.href = url;
      link.download = "project.k511.json";
      link.click();
      URL.revokeObjectURL(url);
      setStatus({ error: false, text: t("projectFile.saved") });
    } catch (error) {
      fail(error);
    }
  }
  async function open(file: File) {
    try {
      const loaded = unpackProject(await file.text());
      for (const entry of loaded.resources)
        await resources.put(entry.record, entry.bytes);
      // One undoable command, like any other edit of the document.
      store.execute({ label: "Open project", apply: () => loaded.document });
      onOpened();
      setStatus({ error: false, text: t("projectFile.opened") });
    } catch (error) {
      fail(error);
    }
  }
  return (
    <>
      {status && (
        <span
          role={status.error ? "alert" : "status"}
          className="project-file-status"
        >
          {status.text}
        </span>
      )}
      <Button
        size="sm"
        variant="ghost"
        icon="save"
        data-tour="save-project"
        disabled={disabled}
        title={t("projectFile.saveHint")}
        onClick={() => void save()}
      >
        {t("projectFile.save")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon="folder-open"
        data-tour="open-project"
        disabled={disabled}
        title={t("projectFile.openHint")}
        onClick={() => input.current?.click()}
      >
        {t("projectFile.open")}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={t("projectFile.file")}
        accept=".json,application/json"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void open(file);
        }}
      />
    </>
  );
}
