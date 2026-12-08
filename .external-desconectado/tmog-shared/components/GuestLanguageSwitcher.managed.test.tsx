import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";

import i18n from "../../i18n/config";
import { GuestLanguageSwitcher } from "./GuestLanguageSwitcher.managed";

function renderSwitcher() {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <GuestLanguageSwitcher />
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe("GuestLanguageSwitcher", () => {
  afterEach(async () => {
    await i18n.changeLanguage("es");
  });

  it("offers both supported languages as radio options", () => {
    renderSwitcher();

    expect(screen.getByRole("radio", { name: "ES" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "EN" })).toBeInTheDocument();
  });

  it("exposes an accessible name beyond the bare language codes", () => {
    renderSwitcher();

    expect(
      screen.getByRole("radiogroup", { name: "Seleccionar idioma" }),
    ).toBeInTheDocument();
  });

  it("marks the active i18n language as checked", async () => {
    renderSwitcher();
    expect(screen.getByRole("radio", { name: "ES" })).toBeChecked();

    await i18n.changeLanguage("en");
    expect(await screen.findByRole("radio", { name: "EN" })).toBeChecked();
  });

  it("switches the language when another option is picked", async () => {
    const user = userEvent.setup();
    const changeLanguage = vi.spyOn(i18n, "changeLanguage");

    renderSwitcher();
    await user.click(screen.getByRole("radio", { name: "EN" }));

    expect(changeLanguage).toHaveBeenCalledWith("en");
    changeLanguage.mockRestore();
  });

  it("is reachable and operable with the keyboard", async () => {
    const user = userEvent.setup();
    const changeLanguage = vi.spyOn(i18n, "changeLanguage");

    renderSwitcher();
    await user.tab();

    expect(screen.getByRole("radio", { name: "ES" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");

    expect(changeLanguage).toHaveBeenCalledWith("en");
    changeLanguage.mockRestore();
  });

  it("re-renders its labels in the language picked by the user", async () => {
    renderSwitcher();

    await i18n.changeLanguage("en");

    expect(
      await screen.findByRole("radiogroup", { name: "Select language" }),
    ).toBeInTheDocument();
  });
});
