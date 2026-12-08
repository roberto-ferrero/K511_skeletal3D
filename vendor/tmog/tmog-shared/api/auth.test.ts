import { describe, expect, it } from "vitest";
import type { AxiosError } from "axios";

import {
  extractApiErrorDetails,
  extractFieldErrors,
  getApiErrorMessage,
  getApiErrorCode,
} from "./auth";

function axiosError(data: unknown, status = 422): AxiosError {
  return {
    isAxiosError: true,
    response: { status, data, statusText: "", headers: {}, config: {} },
  } as AxiosError;
}

describe("extractApiErrorDetails", () => {
  it("returns the raw details array from #317 contract", () => {
    const err = axiosError({
      error: {
        details: [
          {
            field: "password",
            code: "INVALID_FORMAT",
            message: "must contain at least one number",
          },
        ],
      },
    });

    expect(extractApiErrorDetails(err)).toEqual([
      {
        field: "password",
        code: "INVALID_FORMAT",
        message: "must contain at least one number",
      },
    ]);
  });
});

describe("extractFieldErrors", () => {
  it("parses #317 error.details into field map", () => {
    const err = axiosError({
      success: false,
      state: 422,
      error: {
        code: "VALIDATION_FAILED",
        message: "Validation failed.",
        target: "User",
        details: [
          {
            field: "password",
            code: "TOO_SHORT",
            message: "should be at least 8 character(s)",
          },
        ],
      },
    });

    expect(extractFieldErrors(err)).toEqual({
      password: "should be at least 8 character(s)",
    });
  });

  it("keeps first message when multiple details share a field", () => {
    const err = axiosError({
      error: {
        details: [
          { field: "password", code: "TOO_SHORT", message: "too short" },
          { field: "password", code: "INVALID_FORMAT", message: "needs upper" },
        ],
      },
    });

    expect(extractFieldErrors(err)).toEqual({ password: "too short" });
  });

  it("falls back to legacy body.errors shape", () => {
    const err = axiosError({ errors: { email: "has already been taken" } });

    expect(extractFieldErrors(err)).toEqual({
      email: "has already been taken",
    });
  });

  it("returns undefined for non-axios errors", () => {
    expect(extractFieldErrors(new Error("nope"))).toBeUndefined();
  });
});

describe("getApiErrorMessage", () => {
  it("returns error.message from #317 contract", () => {
    const err = axiosError({
      error: {
        code: "VALIDATION_FAILED",
        message: "Hay errores en los datos.",
      },
    });

    expect(getApiErrorMessage(err)).toBe("Hay errores en los datos.");
  });
});

describe("getApiErrorCode", () => {
  it("returns error.code from #317 contract", () => {
    const err = axiosError({
      error: { code: "VALIDATION_FAILED", message: "Validation failed." },
    });

    expect(getApiErrorCode(err)).toBe("VALIDATION_FAILED");
  });
});
