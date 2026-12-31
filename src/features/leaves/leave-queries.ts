import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError } from '@/lib/api-error'
import { employeeKeys } from '@/features/employees/employee-queries'
import {
  createLeave,
  deleteLeave,
  getLeave,
  getLeaveStatistics,
  listLeaves,
  listOtherEmployeesOnLeave,
  updateLeave,
} from '@/features/leaves/leaves-api'
import type {
  EmployeeLeaveRequest,
  LeavePageParams,
} from '@/features/leaves/leave-types'

export const leaveKeys = {
  all: ['leaves'] as const,
  list: ({ page, size }: LeavePageParams) =>
    ['leaves', 'list', { page, size }] as const,
  detail: (id: string) => ['leaves', 'detail', id] as const,
  statistics: ['leaves', 'statistics'] as const,
  otherEmployees: (range: LeaveRange) =>
    ['leaves', 'otherEmployees', range] as const,
}

/** The employee and dates a leave is being planned for. */
export interface LeaveRange {
  employeeId: string
  startDate: string
  endDate: string
}

export function useLeavesPage(params: LeavePageParams) {
  return useQuery({
    queryKey: leaveKeys.list(params),
    queryFn: ({ signal }) => listLeaves(params, signal),
    // Keep showing the previous page while the next one loads.
    placeholderData: keepPreviousData,
  })
}

/** Under `leaveKeys.all`, so every create, update and delete refreshes it. */
export function useLeaveStatistics() {
  return useQuery({
    queryKey: leaveKeys.statistics,
    queryFn: ({ signal }) => getLeaveStatistics(signal),
    // The periods move with the clock, so always load fresh on page load.
    staleTime: 0,
  })
}

/** Always refetches on mount so viewing and editing start from the latest server state. */
export function useLatestLeave(id: string) {
  return useQuery({
    queryKey: leaveKeys.detail(id),
    queryFn: ({ signal }) => getLeave(id, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/**
 * Other employees on leave during the range. The range is part of the query
 * key, so a changed employee or date never shows an earlier range's answer,
 * and a superseded request is aborted. Nothing is kept once unmounted.
 */
export function useOtherEmployeesOnLeave(range: LeaveRange) {
  return useQuery({
    queryKey: leaveKeys.otherEmployees(range),
    queryFn: ({ signal }) => listOtherEmployeesOnLeave(range, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/**
 * Every successful change refreshes the leave lists. A 404 or 409 means the
 * cached data no longer matches the server, so it is refreshed then too.
 */
function useRefreshLeaves() {
  const queryClient = useQueryClient()
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: leaveKeys.all }),
      // Employee leave summaries are computed by the backend from the leaves.
      queryClient.invalidateQueries({ queryKey: employeeKeys.leaveSummaryAll }),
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

/** Creates a leave, or updates the leave `id` when one is given. */
export function useSaveLeave(id: string | null) {
  const { refresh, refreshAfterStaleError } = useRefreshLeaves()
  return useMutation({
    mutationFn: (body: EmployeeLeaveRequest) =>
      id === null ? createLeave(body) : updateLeave(id, body),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}

export function useDeleteLeave() {
  const { refresh, refreshAfterStaleError } = useRefreshLeaves()
  return useMutation({
    mutationFn: (id: string) => deleteLeave(id),
    onSuccess: refresh,
    onError: refreshAfterStaleError,
  })
}
