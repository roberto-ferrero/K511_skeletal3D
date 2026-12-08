import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useBlocker, type BlockerFunction } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Alert, Button, Modal, Text } from "@tmog/react";
import { registerNavigationGuard } from "@shared/spa/router";

import { useTimelineSession } from "./timelineContext";

/** Mounted with the editor session, even when its Timeline panel is hidden. */
export function TimelineNavigationGuard() {
  const session = useTimelineSession();
  const { t } = useTranslation("game-editor");
  const [documentNavigation, setDocumentNavigation] = useState<
    (() => void) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const sessionSaving = useSyncExternalStore(
    session.subscribe,
    session.isSaving,
  );
  const pendingSave = saving || sessionSaving;
  const savingRef = useRef(false);
  const mounted = useRef(true);
  const pendingDocument = useRef<(() => void) | null>(null);
  const blocker = useBlocker(
    useCallback<BlockerFunction>(
      ({ currentLocation, nextLocation }) =>
        session.hasUnsavedChanges() &&
        (currentLocation.pathname !== nextLocation.pathname ||
          new URLSearchParams(currentLocation.search).get("page") !==
            new URLSearchParams(nextLocation.search).get("page")),
      [session],
    ),
  );
  const blockerRef = useRef(blocker);
  blockerRef.current = blocker;
  const opened = blocker.state === "blocked" || documentNavigation !== null;

  useEffect(() => {
    if (opened) session.cancelPendingEdits();
    else setSaveFailed(false);
  }, [opened, session]);

  useEffect(() => {
    mounted.current = true;
    const guard = (continueNavigation: () => void) => {
      if (!session.hasUnsavedChanges()) return false;
      // Keep one pending action: a second click must not overwrite a save.
      if (!pendingDocument.current && blockerRef.current.state !== "blocked") {
        pendingDocument.current = continueNavigation;
        setDocumentNavigation(() => continueNavigation);
      }
      return true;
    };
    const unregister = registerNavigationGuard(guard);
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!session.hasUnsavedChanges()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }
      const anchor = event.target.closest("a[href]");
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("href")?.startsWith("#") ||
        (anchor.target && anchor.target !== "_self")
      ) {
        return;
      }
      const target = new URL(anchor.href, window.location.href);
      if (
        target.origin !== window.location.origin ||
        (target.pathname === window.location.pathname &&
          target.search === window.location.search &&
          target.hash)
      ) {
        return;
      }
      if (guard(() => window.location.assign(target.href)))
        event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    // React Router links have already prevented their native click here.
    document.addEventListener("click", onClick);
    return () => {
      mounted.current = false;
      unregister();
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick);
    };
  }, [session]);

  const cancel = () => {
    if (savingRef.current) return;
    pendingDocument.current = null;
    setDocumentNavigation(null);
    setSaveFailed(false);
    if (blockerRef.current.state === "blocked") blockerRef.current.reset();
  };
  const proceed = () => {
    const continueDocumentNavigation = pendingDocument.current;
    pendingDocument.current = null;
    setDocumentNavigation(null);
    if (continueDocumentNavigation) {
      if (blockerRef.current.state === "blocked") blockerRef.current.reset();
      continueDocumentNavigation();
    } else if (blockerRef.current.state === "blocked") {
      blockerRef.current.proceed();
    }
  };
  const discard = () => {
    if (savingRef.current || session.isSaving()) return;
    session.discardAll();
    if (!session.hasUnsavedChanges()) proceed();
  };
  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      const saved = await session.saveAll();
      if (!mounted.current) return;
      if (saved && !session.hasUnsavedChanges()) proceed();
      else setSaveFailed(true);
    } catch {
      if (mounted.current) setSaveFailed(true);
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={cancel}
      title={t("timeline.unsaved_title")}
      headerDivider={false}
      closeOnEscape={!saving}
      closeOnClickOutside={!saving}
      closeButtonProps={{
        "aria-label": t("timeline.cancel"),
        disabled: saving,
      }}
      actions={
        <div className="flex w-full flex-wrap justify-end gap-sm">
          <Button data-autofocus disabled={saving} onClick={cancel}>
            {t("timeline.cancel")}
          </Button>
          <Button variant="danger" disabled={pendingSave} onClick={discard}>
            {t("timeline.discard")}
          </Button>
          <Button
            loading={pendingSave}
            disabled={pendingSave}
            aria-label={t(
              pendingSave ? "timeline.saving" : "timeline.save_continue",
            )}
            onClick={() => void save()}
          >
            {t(pendingSave ? "timeline.saving" : "timeline.save_continue")}
          </Button>
        </div>
      }
    >
      <Text>{t("timeline.unsaved_message")}</Text>
      {saveFailed && (
        <Alert severity="error" className="mt-sm" role="alert">
          {t("timeline.save_error")}
        </Alert>
      )}
    </Modal>
  );
}
