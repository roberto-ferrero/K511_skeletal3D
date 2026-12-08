import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";

import {
  handleMutationCacheError,
  notifyGlobalMutationError,
  shouldShowGlobalMutationError,
} from "./mutationGlobalErrorHandler";
import { SUPPRESS_GLOBAL_ERROR } from "./mutationMeta";

const showNotification = vi.fn();

vi.mock("@mantine/notifications", () => ({
  showNotification: (...args: unknown[]) => showNotification(...args),
}));

function mutationWithMeta(
  meta: Record<string, unknown> = {},
): Mutation<unknown, unknown, unknown, unknown> {
  return { meta } as Mutation<unknown, unknown, unknown, unknown>;
}

function axiosError(status: number, data?: unknown): AxiosError {
  return {
    isAxiosError: true,
    response: { status, data, statusText: "", headers: {}, config: {} },
  } as AxiosError;
}

describe("shouldShowGlobalMutationError", () => {
  it("returns false when mutation opts out via meta", () => {
    expect(
      shouldShowGlobalMutationError(
        axiosError(500),
        mutationWithMeta({ [SUPPRESS_GLOBAL_ERROR]: true }),
      ),
    ).toBe(false);
  });

  it("returns false for 401 and 403", () => {
    expect(
      shouldShowGlobalMutationError(axiosError(401), mutationWithMeta()),
    ).toBe(false);
    expect(
      shouldShowGlobalMutationError(axiosError(403), mutationWithMeta()),
    ).toBe(false);
  });

  it("returns false for 422 with #317 field details", () => {
    const err = axiosError(422, {
      error: {
        details: [{ field: "password", code: "TOO_SHORT", message: "short" }],
      },
    });
    expect(shouldShowGlobalMutationError(err, mutationWithMeta())).toBe(false);
  });

  it("returns true for 422 without details", () => {
    expect(
      shouldShowGlobalMutationError(
        axiosError(422, { error: { message: "Validation failed." } }),
        mutationWithMeta(),
      ),
    ).toBe(true);
  });

  it("returns true for unhandled server errors", () => {
    expect(
      shouldShowGlobalMutationError(axiosError(500), mutationWithMeta()),
    ).toBe(true);
  });
});

describe("notifyGlobalMutationError", () => {
  beforeEach(() => {
    showNotification.mockReset();
  });

  it("shows API message when present", () => {
    notifyGlobalMutationError(
      axiosError(500, { error: { message: "Server overloaded" } }),
    );

    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Server overloaded",
        color: "red",
      }),
    );
  });

  it("falls back to i18n when API message is missing", () => {
    notifyGlobalMutationError(axiosError(500, {}));

    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "No se pudo completar la operación",
        color: "red",
      }),
    );
  });
});

describe("handleMutationCacheError", () => {
  beforeEach(() => {
    showNotification.mockReset();
  });

  it("does not notify when suppressed", () => {
    handleMutationCacheError(
      axiosError(500),
      mutationWithMeta({ [SUPPRESS_GLOBAL_ERROR]: true }),
    );
    expect(showNotification).not.toHaveBeenCalled();
  });

  it("notifies for unhandled mutation errors", () => {
    handleMutationCacheError(axiosError(500), mutationWithMeta());
    expect(showNotification).toHaveBeenCalledTimes(1);
  });
});
