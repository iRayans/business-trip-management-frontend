import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError } from '@/lib/api-error'
import {
  createOvertimeBatch,
  deleteOvertime,
  getOvertime,
  listEligibleEmployees,
  listOvertime,
  updateOvertime,
} from '@/features/overtime/overtime-api'
import type {
  EligibleEmployeePageParams,
  OvertimeBatchRequest,
  OvertimePageParams,
} from '@/features/overtime/overtime-types'

export const overtimeKeys = {
  all: ['overtime'] as const,
  list: ({ page, size, search, year, month }: OvertimePageParams) =>
    [
      'overtime',
      'list',
      {
        page,
        size,
        search: search ?? '',
        year: year ?? '',
        month: month ?? '',
      },
    ] as const,
  employees: ({ page, size, search }: EligibleEmployeePageParams) =>
    ['overtime', 'employees', { page, size, search: search ?? '' }] as const,
  edit: (id: string) => ['overtime', 'edit', id] as const,
}

export function useOvertimePage(params: OvertimePageParams) {
  return useQuery({
    queryKey: overtimeKeys.list(params),
    queryFn: ({ signal }) => listOvertime(params, signal),
    // Keep showing the previous page while the next one loads.
    placeholderData: keepPreviousData,
  })
}

/** Eligible civilian employees for the picker, searched by the backend. */
export function useEligibleEmployeesPage(params: EligibleEmployeePageParams) {
  return useQuery({
    queryKey: overtimeKeys.employees(params),
    queryFn: ({ signal }) => listEligibleEmployees(params, signal),
    placeholderData: keepPreviousData,
  })
}

/** Always refetches on mount so edits start from the latest server state. */
export function useLatestOvertime(id: string) {
  return useQuery({
    queryKey: overtimeKeys.edit(id),
    queryFn: ({ signal }) => getOvertime(id, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/**
 * A 404 or 409 means cached data no longer matches the server (the record was
 * removed or the employee is no longer eligible), so it is refetched.
 */
function useRefreshOvertime() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: overtimeKeys.all })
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

/**
 * Creates one record per month in a single batch request, or updates the
 * record `id` (exactly one month) when one is given.
 */
export function useSaveOvertime(id: string | null) {
  const { refresh, refreshAfterStaleError } = useRefreshOvertime()
  return useMutation({
    mutationFn: ({ employeeId, year, months }: OvertimeBatchRequest) => {
      if (id === null) return createOvertimeBatch({ employeeId, year, months })
      const [month] = months
      if (month === undefined || months.length !== 1) {
        throw new ApiError('badRequest')
      }
      return updateOvertime(id, { employeeId, year, month })
    },
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}

export function useDeleteOvertime() {
  const { refresh, refreshAfterStaleError } = useRefreshOvertime()
  return useMutation({
    mutationFn: (id: string) => deleteOvertime(id),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}
