import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";

import i18n from "../../../i18n/config";
import {
  PROFILE_SHELL_SHORTCUTS_HREF,
  ShellShortcutsRail,
} from "./ShellShortcutsRail";

vi.mock("@shared/api/personalization", () => ({
  useShellShortcuts: () => ({
    shortcuts: [
      { kind: "url", url: "https://example.com", label: "Mi enlace" },
    ],
    isLoading: false,
  }),
}));

vi.mock("../../../features/accounts/hooks/useShortcutResourceName", () => ({
  useShortcutResourceName: () => ({ text: "Label", isLoading: false }),
}));

function renderRail() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <MemoryRouter>
            <ShellShortcutsRail />
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("ShellShortcutsRail", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
  });

  it("muestra enlace al recurso y enlace de editar a la configuración de accesos", () => {
    renderRail();

    const resourceLink = screen.getByRole("link", { name: /Mi enlace/i });
    expect(resourceLink).toHaveAttribute("href", "https://example.com");
    expect(resourceLink).toHaveAttribute("target", "_blank");

    const editLink = screen.getByRole("link", { name: "Editar acceso" });
    expect(editLink).toHaveAttribute("href", PROFILE_SHELL_SHORTCUTS_HREF);
  });
});
