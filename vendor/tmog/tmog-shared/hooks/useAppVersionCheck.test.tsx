import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isNewerBuild, useAppVersionCheck } from "./useAppVersionCheck";

describe("isNewerBuild", () => {
  it("ignores the local dev build and a missing remote id", () => {
    expect(isNewerBuild("dev", "abc")).toBe(false);
    expect(isNewerBuild("abc", undefined)).toBe(false);
    expect(isNewerBuild("abc", "abc")).toBe(false);
  });

  it("flags a different remote build", () => {
    expect(isNewerBuild("abc", "def")).toBe(true);
  });
});

describe("useAppVersionCheck", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stays quiet when the remote build matches", async () => {
    vi.stubEnv("VITE_APP_BUILD_ID", "abc");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ buildId: "abc" }),
      }),
    );

    const { result } = renderHook(() => useAppVersionCheck());

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });

  it("reports an update when the remote build differs", async () => {
    vi.stubEnv("VITE_APP_BUILD_ID", "abc");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ buildId: "def" }),
      }),
    );

    const { result } = renderHook(() => useAppVersionCheck());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("stays quiet when the version request fails", async () => {
    vi.stubEnv("VITE_APP_BUILD_ID", "abc");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const { result } = renderHook(() => useAppVersionCheck());

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });
});
