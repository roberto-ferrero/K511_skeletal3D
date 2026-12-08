import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";

const mockApiPost = vi.fn();
const mockInvalidateQueries = vi.fn();

vi.mock("@shared/api/client", () => ({
  apiPost: (...args: unknown[]) => mockApiPost(...args),
  apiGet: vi.fn(),
  apiDelete: vi.fn(),
  apiPatch: vi.fn(),
  apiPut: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
  };
});

import { useCloneDriveNode } from "./drive";

function makeWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
}

describe("useCloneDriveNode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls apiPost with the correct URL on mutate", async () => {
    mockApiPost.mockResolvedValue({
      data: { id: "clone-1", name: "Foo_1", type: "project", folder_id: null },
    });

    const { result } = renderHook(() => useCloneDriveNode(), {
      wrapper: makeWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ type: "project", id: "abc" });
    });

    expect(mockApiPost).toHaveBeenCalledWith(
      "/api/v1/drive/nodes/project/abc/clone",
    );
  });

  it("calls invalidateQueries with queryKey ['drive'] on success", async () => {
    mockApiPost.mockResolvedValue({
      data: { id: "clone-1", name: "Foo_1", type: "project", folder_id: null },
    });

    const { result } = renderHook(() => useCloneDriveNode(), {
      wrapper: makeWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ type: "project", id: "abc" });
    });

    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ["drive"] });
  });

  it("does NOT call invalidateQueries on error", async () => {
    mockApiPost.mockRejectedValue(new Error("forbidden"));

    const { result } = renderHook(() => useCloneDriveNode(), {
      wrapper: makeWrapper(),
    });

    await act(async () => {
      await result.current
        .mutateAsync({ type: "project", id: "abc" })
        .catch(() => {});
    });

    expect(mockInvalidateQueries).not.toHaveBeenCalled();
  });
});
