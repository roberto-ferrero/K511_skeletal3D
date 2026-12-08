/** Mutation meta: skip the global MutationCache error toast (page handles the error). */
export const SUPPRESS_GLOBAL_ERROR = "suppressGlobalError" as const;

export type SuppressGlobalErrorMeta = {
  [SUPPRESS_GLOBAL_ERROR]?: boolean;
};

export function suppressGlobalErrorMeta(): { meta: SuppressGlobalErrorMeta } {
  return { meta: { [SUPPRESS_GLOBAL_ERROR]: true } };
}
