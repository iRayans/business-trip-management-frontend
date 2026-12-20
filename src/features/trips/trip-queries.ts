import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError } from '@/lib/api-error'
import {
  allowanceKeys,
  employeeKeys,
} from '@/features/employees/employee-queries'
import {
  completeTrip,
  createTrip,
  getTrip,
  listTrips,
  startTrip,
  updateTrip,
} from '@/features/trips/trips-api'
import type { TripPageParams, TripRequest } from '@/features/trips/trip-types'

export const tripKeys = {
  all: ['trips'] as const,
  list: ({ page, size, search, type }: TripPageParams) =>
    [
      'trips',
      'list',
      { page, size, search: search ?? '', type: type ?? '' },
    ] as const,
  detail: (id: string) => ['trips', 'detail', id] as const,
  edit: (id: string) => ['trips', 'edit', id] as const,
}

export function useTripsPage(params: TripPageParams) {
  return useQuery({
    queryKey: tripKeys.list(params),
    queryFn: ({ signal }) => listTrips(params, signal),
    // Keep showing the previous page while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export function useTrip(id: string) {
  return useQuery({
    queryKey: tripKeys.detail(id),
    queryFn: ({ signal }) => getTrip(id, signal),
  })
}

/** Always refetches on mount so edits start from the latest server state. */
export function useLatestTrip(id: string) {
  return useQuery({
    queryKey: tripKeys.edit(id),
    queryFn: ({ signal }) => getTrip(id, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/**
 * A 404 or 409 means the cached trip no longer matches the server (it was
 * deleted or its status changed), so affected data is refetched.
 * Employee allowances and trip histories are server-computed from trips
 * (completing a trip changes consumption), so they are refreshed as well.
 */
function useRefreshTrips() {
  const queryClient = useQueryClient()
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: tripKeys.all }),
      queryClient.invalidateQueries({ queryKey: allowanceKeys.all }),
      queryClient.invalidateQueries({ queryKey: employeeKeys.tripsAll }),
    ])
  const refreshAfterStaleError = (error: unknown) => {
    if (
      error instanceof ApiError &&
      (error.kind === 'conflict' || error.kind === 'notFound')
    ) {
      return refresh()
    }
  }
  return { refresh, refreshAfterStaleError }
}

export function useCreateTrip() {
  const { refresh } = useRefreshTrips()
  return useMutation({
    mutationFn: (body: TripRequest) => createTrip(body),
    onSuccess: refresh,
  })
}

export function useUpdateTrip(id: string) {
  const { refresh, refreshAfterStaleError } = useRefreshTrips()
  return useMutation({
    mutationFn: (body: TripRequest) => updateTrip(id, body),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}

export function useStartTrip(id: string) {
  const { refresh, refreshAfterStaleError } = useRefreshTrips()
  return useMutation({
    mutationFn: (actualStartDate: string) => startTrip(id, actualStartDate),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}

export function useCompleteTrip(id: string) {
  const { refresh, refreshAfterStaleError } = useRefreshTrips()
  return useMutation({
    mutationFn: (actualEndDate: string) => completeTrip(id, actualEndDate),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}
