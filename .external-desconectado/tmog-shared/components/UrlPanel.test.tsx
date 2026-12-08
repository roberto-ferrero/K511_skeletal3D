import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";

import i18n from "../../i18n/config";
import { UrlPanel, WORK_STATUS_LABEL } from "./UrlPanel.container";

function renderPanel(props: Parameters<typeof UrlPanel>[0] = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <UrlPanel {...props} />
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe("UrlPanel", () => {
  it("renders the title section and status dot", () => {
    renderPanel();
    expect(screen.getByTestId("url-panel")).toBeInTheDocument();
    expect(screen.getByTestId("url-panel-status-dot")).toBeInTheDocument();
  });

  it("shows Borrador when no workStatus is provided", () => {
    renderPanel({ workStatus: null });
    const label = screen.getByTestId("url-panel-status-label");
    expect(label).toHaveTextContent(
      i18n.t("url_panel.status_draft", { ns: "common" }),
    );
  });

  it("shows mapped label for draft work_status", () => {
    renderPanel({ workStatus: "draft" });
    const label = screen.getByTestId("url-panel-status-label");
    expect(label).toHaveTextContent(WORK_STATUS_LABEL["draft"]);
  });

  it("shows mapped label for done work_status", () => {
    renderPanel({ workStatus: "done" });
    const label = screen.getByTestId("url-panel-status-label");
    expect(label).toHaveTextContent(WORK_STATUS_LABEL["done"]);
  });

  it("shows mapped label for in_progress work_status", () => {
    renderPanel({ workStatus: "in_progress" });
    const label = screen.getByTestId("url-panel-status-label");
    expect(label).toHaveTextContent(WORK_STATUS_LABEL["in_progress"]);
  });

  it("falls back to raw value for unknown work_status", () => {
    renderPanel({ workStatus: "custom_status" });
    const label = screen.getByTestId("url-panel-status-label");
    expect(label).toHaveTextContent("custom_status");
  });

  it("renders three URL rows", () => {
    renderPanel();
    const rows = screen.getByTestId("url-panel-url-rows");
    expect(rows.children).toHaveLength(3);
  });

  it("renders the publish button as disabled", () => {
    renderPanel();
    const button = screen.getByTestId("url-panel-publish-button");
    expect(button).toBeDisabled();
  });

  it("publish button does not call any network function on render", () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    renderPanel({ workStatus: "draft" });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("shows slug input with provided slug value", () => {
    renderPanel({ slug: "my-project" });
    const input = screen.getByTestId(
      "url-panel-slug-input",
    ) as HTMLInputElement;
    expect(input.value).toBe("my-project");
  });

  it("shows empty slug input when no slug provided", () => {
    renderPanel({ slug: null });
    const input = screen.getByTestId(
      "url-panel-slug-input",
    ) as HTMLInputElement;
    expect(input.value).toBe("");
  });
});
