import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@shared/api/client", () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
  apiPut: vi.fn(),
  apiDelete: vi.fn(),
}));

import { apiGet } from "@shared/api/client";

import { useDriveFactsheet, useProjectFactsheet } from "./drive";

// Mirrors the app-wide defaults in queryClient.ts, which skip focus refetches.
const makeWrapper = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30_000 },
    },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
};

const regainFocus = () =>
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });

describe("factsheet queries on window focus", () => {
  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.mocked(apiGet).mockReset();
  });

  it("the Game Engine refetches the project factsheet when the tab regains focus", async () => {
    vi.mocked(apiGet).mockResolvedValue({ data: { id: "fs-1", values: {} } });
    const { unmount } = renderHook(() => useProjectFactsheet("fs-1"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(1));

    regainFocus();

    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2));
    unmount();
  });

  it("the Drive editor keeps the app default and does not refetch on focus", async () => {
    vi.mocked(apiGet).mockResolvedValue({ data: { id: "fs-1", values: {} } });
    const { unmount } = renderHook(() => useDriveFactsheet("fs-1"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(1));

    regainFocus();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(apiGet).toHaveBeenCalledTimes(1);
    unmount();
  });
});
