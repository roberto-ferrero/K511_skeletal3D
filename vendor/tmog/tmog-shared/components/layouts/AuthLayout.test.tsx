import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";

import i18n from "../../../i18n/config";
import { AuthLayout } from "./AuthLayout";

function renderAuthLayout(props: { showLanguageSwitcher?: boolean } = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AuthLayout {...props}>
          <p>content</p>
        </AuthLayout>
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe("AuthLayout", () => {
  it("shows the guest language switcher by default", () => {
    renderAuthLayout();

    expect(
      screen.getByRole("radiogroup", { name: "Seleccionar idioma" }),
    ).toBeInTheDocument();
  });

  it("hides the guest language switcher when the page opts out", () => {
    renderAuthLayout({ showLanguageSwitcher: false });

    expect(
      screen.queryByRole("radiogroup", { name: "Seleccionar idioma" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "EN" })).not.toBeInTheDocument();
  });

  it("paints a flat background token with no decorative layers", () => {
    const { container } = renderAuthLayout();

    expect(container.querySelector("article")).toHaveClass("bg-background");
    expect(container.querySelector(".login-bg-pattern")).toBeNull();
    expect(container.querySelector(".login-bg-circle")).toBeNull();
  });

  it("renders its children either way", () => {
    const { unmount } = renderAuthLayout();
    expect(screen.getByText("content")).toBeInTheDocument();
    unmount();

    renderAuthLayout({ showLanguageSwitcher: false });
    expect(screen.getByText("content")).toBeInTheDocument();
  });
});
