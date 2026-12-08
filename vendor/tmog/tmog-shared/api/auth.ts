import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

// Relative, not `@/i18n/config`: inside src/shared the `@/*` alias remaps to
// src/shared/* (see src/shared/tsconfig.lib.json).
import type { SupportedLanguage } from "../../i18n/config";

import { apiDelete, apiGet, apiPost } from "./client";
import { suppressGlobalErrorMeta } from "./mutationMeta";

export type LoginPayload = {
  email: string;
  password: string;
  remember_me?: boolean;
};

export type LoginResponse =
  | { user: CurrentUser; totp_required?: false }
  | { totp_required: true; user?: never };

export type RegisterPayload = {
  email: string;
  password: string;
  password_confirmation: string;
  name?: string;
  /** Optional; the backend falls back to the system default when omitted. */
  language?: SupportedLanguage;
};

export type ResetPasswordRequestPayload = {
  email: string;
};

export type ResetPasswordPayload = {
  token: string;
  password: string;
  password_confirmation: string;
};

export type CurrentUser = {
  id: string;
  email: string;
  name?: string | null;
  avatar?: string | null;
  language?: string | null;
  roles?: string[];
  groups?: string[];
  can_edit_roles?: boolean;
};

type MeResponse = { user: CurrentUser };

export type FieldErrors = Partial<Record<string, string | string[]>>;

export type ApiErrorDetail = {
  field: string;
  code: string;
  message: string;
};

function detailsToFieldErrors(details: ApiErrorDetail[]): FieldErrors {
  const result: FieldErrors = {};
  for (const detail of details) {
    if (result[detail.field] == null) {
      result[detail.field] = detail.message;
    }
  }
  return result;
}

export function extractApiErrorDetails(
  err: unknown,
): ApiErrorDetail[] | undefined {
  if (!isAxiosError(err)) return undefined;
  const body = err.response?.data as Record<string, unknown> | undefined;
  const details = (body?.error as { details?: ApiErrorDetail[] } | undefined)
    ?.details;
  return details?.length ? details : undefined;
}

export function extractFieldErrors(err: unknown): FieldErrors | undefined {
  if (!isAxiosError(err)) return undefined;
  const body = err.response?.data as Record<string, unknown> | undefined;
  if (!body) return undefined;

  const legacy = body.errors as FieldErrors | undefined;
  if (legacy) return legacy;

  const details = extractApiErrorDetails(err);
  if (!details?.length) return undefined;

  const mapped = detailsToFieldErrors(details);
  return Object.keys(mapped).length > 0 ? mapped : undefined;
}

export function getApiErrorMessage(err: unknown): string | undefined {
  if (!isAxiosError(err)) return undefined;
  const body = err.response?.data as
    | { error?: { message?: string } }
    | undefined;
  return body?.error?.message;
}

export function getApiErrorCode(err: unknown): string | undefined {
  if (!isAxiosError(err)) return undefined;
  const body = err.response?.data as { error?: { code?: string } } | undefined;
  return body?.error?.code;
}

export function useLogin() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (payload: LoginPayload) =>
      apiPost<LoginResponse>("/api/v1/session", { session: payload }),
  });
}

export function useLogout() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: () => apiDelete<Record<string, never>>("/api/v1/session"),
  });
}

export function useRegister() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (payload: RegisterPayload) =>
      apiPost<{ message: string }>("/api/v1/auth/registration", {
        user: payload,
      }),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (payload: ResetPasswordRequestPayload) =>
      apiPost<{ message: string }>(
        "/api/v1/auth/password/request-reset",
        payload,
      ),
  });
}

export function useResetPassword() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (payload: ResetPasswordPayload) =>
      apiPost<{ message: string }>("/api/v1/auth/password/reset", payload),
  });
}

export function useVerifyTotpLogin() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (code: string) =>
      apiPost<{ user: CurrentUser }>("/api/v1/session/totp", { code }),
  });
}

export function useResendConfirmation() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (email: string) =>
      apiPost<{ message: string }>("/api/v1/auth/confirmation/resend", {
        email,
      }),
  });
}

export function useConfirmEmail() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (token: string) =>
      apiPost<{ message: string }>("/api/v1/auth/confirmation/confirm", {
        token,
      }),
  });
}

export type CompleteGoogleProfilePayload = {
  name: string;
};

export function useCompleteGoogleProfile() {
  return useMutation({
    ...suppressGlobalErrorMeta(),
    mutationFn: (payload: CompleteGoogleProfilePayload) =>
      apiPost<{ user: CurrentUser }>(
        "/api/v1/auth/google/complete-profile",
        payload,
      ),
  });
}

export function useCurrentUser() {
  return useQuery<CurrentUser | null>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      try {
        const { user } = await apiGet<MeResponse>("/api/v1/me");
        return user;
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 401) return null;
        throw err;
      }
    },
  });
}
