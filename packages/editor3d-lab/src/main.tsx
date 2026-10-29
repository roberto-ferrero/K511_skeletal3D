import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@mantine/core/styles.css";
import "@tmog/react/styles.css";
import { EditorLab } from "./EditorLab";
const container = document.getElementById("root");
if (!container) throw new Error("Missing laboratory mount point");
createRoot(container).render(
  <StrictMode>
    <EditorLab />
  </StrictMode>,
);
