import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useAuthStore } from "@shared/stores/useAuthStore";
import { GuestRoute } from "./GuestRoute.container";

function renderAt(path: string, allowTotp = false) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path={path}
          element={
            <GuestRoute allowTotp={allowTotp}>
              <p>guest form</p>
            </GuestRoute>
          }
        />
        <Route path="/" element={<p>home</p>} />
        <Route path="/login/two-factor" element={<p>totp</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GuestRoute", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      status: "unauthenticated",
      hydrate: vi.fn(),
    });
  });

  it("renders the guest form when there is no session", () => {
    renderAt("/login");
    expect(screen.getByText("guest form")).toBeInTheDocument();
  });

  it("sends an authenticated user to the home page", () => {
    useAuthStore.setState({ status: "authenticated" });
    renderAt("/register");
    expect(screen.getByText("home")).toBeInTheDocument();
  });

  it("sends a pending second factor to the TOTP page", () => {
    useAuthStore.setState({ status: "totp_required" });
    renderAt("/accounts/password/new");
    expect(screen.getByText("totp")).toBeInTheDocument();
  });

  it("keeps the TOTP page mounted while the second factor is pending", () => {
    useAuthStore.setState({ status: "totp_required" });
    renderAt("/login/two-factor", true);
    expect(screen.getByText("guest form")).toBeInTheDocument();
  });
});
