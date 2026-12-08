import { MutationCache, QueryClient } from "@tanstack/react-query";

import { handleMutationCacheError } from "./mutationGlobalErrorHandler";

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      handleMutationCacheError(error, mutation);
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: {
      retry: 0,
    },
  },
});
