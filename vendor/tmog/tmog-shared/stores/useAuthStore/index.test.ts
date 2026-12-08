const mocks = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiDelete: vi.fn(),
  markAuthConfirmed: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock("@shared/api/client", () => ({
  apiGet: mocks.apiGet,
  apiPost: mocks.apiPost,
  apiDelete: mocks.apiDelete,
  markAuthConfirmed: mocks.markAuthConfirmed,
}));

vi.mock("@shared/stores/useSocketStore", () => ({
  disconnect: mocks.disconnect,
}));

import { useAuthStore } from "./index";

const ALICE = { id: "u1", email: "alice@example.com" };

describe("useAuthStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, status: "idle" });
    window.userToken = "stale-token";
  });

  describe("login", () => {
    it("confirms the session against /api/v1/me before finishing", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      mocks.apiGet.mockResolvedValueOnce({ user: ALICE });

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      expect(mocks.apiGet).toHaveBeenCalledWith(
        "/api/v1/me",
        expect.objectContaining({ skipAuthRedirect: true }),
      );
      expect(mocks.markAuthConfirmed).toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("authenticated");
      expect(useAuthStore.getState().user).toEqual(ALICE);
    });

    it("drops any socket bound to a previous identity", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      mocks.apiGet.mockResolvedValueOnce({ user: ALICE });

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      expect(mocks.disconnect).toHaveBeenCalled();
      expect(window.userToken).toBe("");
    });

    it("retries the confirmation once before giving up on the guards", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      mocks.apiGet
        .mockRejectedValueOnce(new Error("network"))
        .mockResolvedValueOnce({ user: ALICE });

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      // A single hiccup must not leave the redirect guards disarmed for the
      // rest of the page session — a genuine 403 would stop reaching /403.
      expect(mocks.apiGet).toHaveBeenCalledTimes(2);
      expect(mocks.markAuthConfirmed).toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("authenticated");
    });

    it("still authenticates when both confirmation attempts fail", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      mocks.apiGet.mockRejectedValue(new Error("network"));

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      expect(mocks.apiGet).toHaveBeenCalledTimes(2);
      expect(mocks.markAuthConfirmed).not.toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("authenticated");
      expect(useAuthStore.getState().user).toEqual(ALICE);
    });

    it("does not pretend to be logged in when the new session answers 401", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      const unauthorized = Object.assign(new Error("401"), {
        isAxiosError: true,
        response: { status: 401 },
      });
      mocks.apiGet.mockRejectedValue(unauthorized);

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      expect(useAuthStore.getState().status).toBe("unauthenticated");
      expect(useAuthStore.getState().user).toBeNull();
    });

    it("does not confirm the session when TOTP is still required", async () => {
      mocks.apiPost.mockResolvedValueOnce({ totp_required: true });

      await useAuthStore.getState().login({
        email: ALICE.email,
        password: "secret",
      });

      expect(mocks.apiGet).not.toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("totp_required");
    });
  });

  describe("verifyTotp", () => {
    it("confirms the session after a successful second factor", async () => {
      mocks.apiPost.mockResolvedValueOnce({ user: ALICE });
      mocks.apiGet.mockResolvedValueOnce({ user: ALICE });

      const user = await useAuthStore.getState().verifyTotp("123456");

      expect(user).toEqual(ALICE);
      expect(mocks.markAuthConfirmed).toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("authenticated");
    });
  });

  describe("establishSession", () => {
    it("confirms and resets the socket for a session created outside the form", async () => {
      mocks.apiGet.mockResolvedValueOnce({ user: ALICE });

      await useAuthStore.getState().establishSession(ALICE);

      // This is the Google profile-completion path; plain setUser skipped both.
      expect(mocks.disconnect).toHaveBeenCalled();
      expect(window.userToken).toBe("");
      expect(mocks.markAuthConfirmed).toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe("authenticated");
    });
  });

  describe("logout", () => {
    it("clears the socket identity", async () => {
      mocks.apiDelete.mockResolvedValueOnce({});

      await useAuthStore.getState().logout();

      expect(mocks.disconnect).toHaveBeenCalled();
      expect(window.userToken).toBe("");
      expect(useAuthStore.getState().status).toBe("unauthenticated");
    });
  });
});
