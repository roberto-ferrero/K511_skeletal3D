import { useState } from "react";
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
import "./styles.css";
export interface EditorLabProps {
  documentStore?: DocumentStore;
  initialLanguage?: "en" | "es";
  resourceRepository?: ResourceRepository;
}
/** Public composition boundary; host stores are chosen once, at mount. */
export function EditorLab({
  documentStore,
  resourceRepository,
  initialLanguage = "en",
}: EditorLabProps) {
  const [store] = useState(
    () => documentStore ?? new DocumentStore(createProject()),
  );
  const [i18n] = useState(() => createLabI18n(initialLanguage));
  const [resources] = useState(
    () => resourceRepository ?? new MemoryResourceRepository(),
  );
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider colorScheme="dark">
        <LabShell store={store} resources={resources} />
      </ThemeProvider>
    </I18nextProvider>
  );
}
