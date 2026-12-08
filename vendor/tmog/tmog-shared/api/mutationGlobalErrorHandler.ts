import type { Mutation } from "@tanstack/react-query";
import { showNotification } from "@mantine/notifications";
import { isAxiosError } from "axios";

import i18n from "../../i18n/config";

import { extractApiErrorDetails, getApiErrorMessage } from "./auth";
import { SUPPRESS_GLOBAL_ERROR } from "./mutationMeta";

export function shouldShowGlobalMutationError(
  error: unknown,
  mutation: Mutation<unknown, unknown, unknown, unknown>,
): boolean {
  if (mutation.meta?.[SUPPRESS_GLOBAL_ERROR]) return false;

  if (!isAxiosError(error)) return true;

  const status = error.response?.status;
  if (status === 401 || status === 403) return false;
  if (status === 422 && extractApiErrorDetails(error)?.length) return false;

  return true;
}

export function notifyGlobalMutationError(error: unknown): void {
  showNotification({
    title: i18n.t("common:feedback.error"),
    message: getApiErrorMessage(error) ?? i18n.t("common:errors.api_fallback"),
    color: "red",
  });
}

export function handleMutationCacheError(
  error: unknown,
  mutation: Mutation<unknown, unknown, unknown, unknown>,
): void {
  if (!shouldShowGlobalMutationError(error, mutation)) return;
  notifyGlobalMutationError(error);
}
