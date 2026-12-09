import { useState } from "react";
import { flushSync } from "react-dom";
import { I18nextProvider } from "react-i18next";
import { ThemeProvider } from "@tmog/react";
import {
  createProject,
  DocumentStore,
  MemoryResourceRepository,
  type ResourceRepository,
} from "@k511/core";
import { createLabI18n } from "./i18n";
import { LabShell } from "./LabShell";
import { TutorialProvider } from "./tutorial/TutorialLayer";
import "./styles.css";
export interface EditorLabProps {
  documentStore?: DocumentStore;
  initialLanguage?: "en" | "es";
  resourceRepository?: ResourceRepository;
}
interface Session {
  id: number;
  store: DocumentStore;
  resources: ResourceRepository;
}
/** Public composition boundary; host stores are chosen once, at mount. */
export function EditorLab({
  documentStore,
  resourceRepository,
  initialLanguage = "en",
}: EditorLabProps) {
  const [session, setSession] = useState<Session>(() => ({
    id: 0,
    store: documentStore ?? new DocumentStore(createProject()),
    resources: resourceRepository ?? new MemoryResourceRepository(),
  }));
  const [i18n] = useState(() => createLabI18n(initialLanguage));
  // Tutorials start from an empty editor: a new session replaces the old one.
  const reset = () =>
    flushSync(() =>
      setSession((before) => ({
        id: before.id + 1,
        store: new DocumentStore(createProject()),
        resources: new MemoryResourceRepository(),
      })),
    );
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider colorScheme="dark">
        <TutorialProvider onReset={reset}>
          <LabShell
            key={session.id}
            store={session.store}
            resources={session.resources}
          />
        </TutorialProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}
