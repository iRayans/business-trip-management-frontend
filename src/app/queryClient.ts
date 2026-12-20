import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api-error'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Never retry authentication/validation failures; retry transient failures once.
      retry: (failureCount, error) =>
        failureCount < 1 &&
        error instanceof ApiError &&
        (error.kind === 'network' || error.kind === 'server'),
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
})
