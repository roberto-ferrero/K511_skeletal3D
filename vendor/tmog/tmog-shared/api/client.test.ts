import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@shared/http/httpRequest", async () => {
  const { default: axios } = await import("axios");
  const instance = axios.create();
  return {
    http: {
      instance,
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
    HttpRequest: class {},
  };
});

import "./client";
import { _resetAuthInterceptor, markAuthConfirmed } from "./client";
import { http } from "@shared/http/httpRequest";

function getInterceptorErrorHandler() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handlers = (http.instance.interceptors.response as any)
    .handlers as Array<{
    rejected: (e: unknown) => unknown;
  } | null>;
  const last = handlers.findLast((h) => h !== null);
  return last!.rejected;
}

describe("client.ts 401 interceptor", () => {
  const assignSpy = vi.fn();

  beforeEach(() => {
    assignSpy.mockReset();
    _resetAuthInterceptor();
    vi.mocked(http.get).mockReset();
    Object.defineProperty(window, "location", {
      value: { pathname: "/dashboard", search: "", assign: assignSpy },
      writable: true,
      configurable: true,
    });
  });

  it("does not redirect to /login when skipAuthRedirect is true", async () => {
    markAuthConfirmed();
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/socket-token", skipAuthRedirect: true },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect when the current page is already /login", async () => {
    markAuthConfirmed();
    Object.defineProperty(window, "location", {
      value: { pathname: "/login", search: "", assign: assignSpy },
      writable: true,
      configurable: true,
    });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/drive/folders/123" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect on 5xx or other non-auth errors", async () => {
    markAuthConfirmed();
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 500 },
      config: { url: "/api/v1/drive/folders/123" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect to /login when session is still alive (resource-level 401)", async () => {
    vi.spyOn(http.instance, "get").mockResolvedValueOnce({
      data: { user: {} },
    });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/drive/folders/123" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect on 401 when auth was never confirmed (startup guard)", async () => {
    // _hadSuccessfulAuth is false — no redirect to avoid false positives on startup
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/helpdesk/tickets/123/comments" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect on 401 when session verify confirms session is still valid", async () => {
    markAuthConfirmed();
    // /api/v1/me succeeds — session is still valid, 401 was spurious
    vi.mocked(http.get).mockResolvedValueOnce({ user: { id: "1" } });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/helpdesk/tickets/123/comments" },
    }).catch(() => void 0);

    // Give the async verify a tick to resolve
    await new Promise((r) => setTimeout(r, 0));

    expect(assignSpy).not.toHaveBeenCalled();
  });

  // This test sets module-level redirectingToLogin = true — keep it last.
  it("redirects to /login on 401 when session verify also returns 401", async () => {
    markAuthConfirmed();
    // /api/v1/me also returns 401 — session genuinely expired
    const axiosError = Object.assign(new Error("401"), {
      isAxiosError: true,
      response: { status: 401 },
    });
    vi.mocked(http.get).mockRejectedValueOnce(axiosError);
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 401 },
      config: { url: "/api/v1/drive/folders/123" },
    }).catch(() => void 0);

    await new Promise((r) => setTimeout(r, 0));

    expect(assignSpy).toHaveBeenCalledWith("/login");
  });
});

describe("client.ts 403 interceptor", () => {
  const assignSpy = vi.fn();

  function forbiddenError(status = 403) {
    return Object.assign(new Error(String(status)), {
      isAxiosError: true,
      response: { status },
    });
  }

  beforeEach(() => {
    assignSpy.mockReset();
    _resetAuthInterceptor();
    vi.mocked(http.get).mockReset();
    vi.restoreAllMocks();
    Object.defineProperty(window, "location", {
      value: { pathname: "/dashboard", search: "", assign: assignSpy },
      writable: true,
      configurable: true,
    });
  });

  it("does not redirect on 403 before the session has been confirmed (post-login guard)", async () => {
    // _hadSuccessfulAuth is false — this is the burst of requests fired right
    // after an in-app login, where a transient 403 used to tear the app down.
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
    expect(http.get).not.toHaveBeenCalled();
  });

  it("does not redirect when the replayed request succeeds (transient 403)", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValueOnce({ user: { id: "1" } });
    const requestSpy = vi
      .spyOn(http.instance, "request")
      .mockResolvedValueOnce({ data: {} });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    expect(requestSpy).toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("redirects to /403 when the 403 survives the replay (genuine forbidden)", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValueOnce({ user: { id: "1" } });
    vi.spyOn(http.instance, "request").mockRejectedValueOnce(forbiddenError());
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    expect(assignSpy).toHaveBeenCalledWith("/403");
  });

  it("sends the user to /login when the probe shows the session is gone", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockRejectedValueOnce(forbiddenError(401));
    const requestSpy = vi.spyOn(http.instance, "request");
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    // The failing request was a 403, so the 401 branch never fires for it —
    // the probe owns the redirect, otherwise the page breaks silently.
    expect(requestSpy).not.toHaveBeenCalled();
    expect(assignSpy).toHaveBeenCalledWith("/login");
  });

  it("does not redirect to /403 when the probe fails for a non-auth reason", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockRejectedValueOnce(new Error("network down"));
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect when the user navigated away during the probe", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValueOnce({ user: { id: "1" } });
    vi.spyOn(http.instance, "request").mockImplementationOnce(async () => {
      // The user leaves the page while the replay is still in flight.
      window.location.pathname = "/login";
      throw forbiddenError();
    });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("collapses concurrent 403s onto a single session probe", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValue({ user: { id: "1" } });
    vi.spyOn(http.instance, "request").mockRejectedValue(forbiddenError());
    const onError = getInterceptorErrorHandler();

    const forbidden = {
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    };
    await Promise.all([
      onError(forbidden).catch(() => void 0),
      onError(forbidden).catch(() => void 0),
      onError(forbidden).catch(() => void 0),
    ]);

    expect(vi.mocked(http.get)).toHaveBeenCalledTimes(1);
  });

  it("does not replay non-idempotent requests but still redirects", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValueOnce({ user: { id: "1" } });
    const requestSpy = vi.spyOn(http.instance, "request");
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "post" },
    }).catch(() => void 0);

    expect(requestSpy).not.toHaveBeenCalled();
    expect(assignSpy).toHaveBeenCalledWith("/403");
  });

  it("does not redirect when already on /403", async () => {
    markAuthConfirmed();
    Object.defineProperty(window, "location", {
      value: { pathname: "/403", search: "", assign: assignSpy },
      writable: true,
      configurable: true,
    });
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/me", method: "get" },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not redirect when skipForbiddenRedirect is true", async () => {
    markAuthConfirmed();
    const onError = getInterceptorErrorHandler();

    await onError({
      response: { status: 403 },
      config: { url: "/api/v1/me", skipForbiddenRedirect: true },
    }).catch(() => void 0);

    expect(assignSpy).not.toHaveBeenCalled();
  });

  // This test latches redirectingToForbidden — keep it last.
  it("redirects at most once for a burst of genuine 403s", async () => {
    markAuthConfirmed();
    vi.mocked(http.get).mockResolvedValue({ user: { id: "1" } });
    vi.spyOn(http.instance, "request").mockRejectedValue(forbiddenError());
    const onError = getInterceptorErrorHandler();

    const forbidden = {
      response: { status: 403 },
      config: { url: "/api/v1/accounts/users", method: "get" },
    };
    await onError(forbidden).catch(() => void 0);
    await onError(forbidden).catch(() => void 0);

    expect(assignSpy).toHaveBeenCalledTimes(1);
  });
});
