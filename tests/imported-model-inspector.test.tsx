import { it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";
import { createLabI18n } from "../packages/editor3d-lab/src/i18n";
import { ImportedModelInspector } from "../packages/editor3d-lab/src/ImportedModelInspector";
it("identifies the imported skeleton and directs editing to the single central timeline", () => {
  render(
    <ThemeProvider colorScheme="dark">
      <I18nextProvider i18n={createLabI18n()}>
        <ImportedModelInspector
          editing
          info={{ boneCount: 11, clips: [{ name: "walk", duration: 1 }] }}
        />
      </I18nextProvider>
    </ThemeProvider>,
  );
  expect(screen.getByText(/11 bones/)).toBeInTheDocument();
  expect(
    screen.getByText(/Timeline411 below the viewport/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Play clip" }),
  ).not.toBeInTheDocument();
});
