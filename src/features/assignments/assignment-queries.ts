import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api-error'
import {
  assignEmployees,
  getAllowance,
  getAssignedEmployees,
  removeAssignment,
} from '@/features/assignments/assignments-api'
import {
  allowanceKeys,
  employeeKeys,
} from '@/features/employees/employee-queries'
import { tripKeys } from '@/features/trips/trip-queries'

export const assignmentKeys = {
  all: ['assignments'] as const,
  trip: (tripId: string) => ['assignments', 'trip', tripId] as const,
}

export function useAssignedEmployees(tripId: string) {
  return useQuery({
    queryKey: assignmentKeys.trip(tripId),
    queryFn: ({ signal }) => getAssignedEmployees(tripId, signal),
  })
}

/**
 * Requested per employee (and year) only, never for the whole employee list.
 * Without a year the backend's current year is used.
 */
export function useAllowance(employeeId: string, year?: number) {
  return useQuery({
    queryKey: allowanceKeys.employee(employeeId, year),
    queryFn: ({ signal }) => getAllowance(employeeId, year, signal),
    // Server-computed figures are never reused from an earlier moment.
    gcTime: 0,
  })
}

function useRefreshAssignments(tripId: string) {
  const queryClient = useQueryClient()
  const refreshAssignments = () =>
    queryClient.invalidateQueries({ queryKey: assignmentKeys.trip(tripId) })
  const refreshTrips = () =>
    queryClient.invalidateQueries({ queryKey: tripKeys.all })
  return {
    refreshAfterSuccess: () =>
      Promise.all([
        refreshAssignments(),
        refreshTrips(),
        // Allowance is server-computed; never reuse a figure from before a change.
        queryClient.invalidateQueries({ queryKey: allowanceKeys.all }),
        // The affected employees' trip histories gain or lose this trip.
        queryClient.invalidateQueries({ queryKey: employeeKeys.tripsAll }),
      ]),
    // The cause of a 400/404/409 cannot be told apart reliably, so any of them
    // may mean the cached assignments or trip status are stale.
    refreshAfterStaleError: (error: unknown) => {
      if (
        error instanceof ApiError &&
        (error.kind === 'badRequest' ||
          error.kind === 'notFound' ||
          error.kind === 'conflict')
      ) {
        return Promise.all([
          refreshAssignments(),
          refreshTrips(),
          // The employee list decides who can be selected (e.g. a newly inactive employee).
          queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
        ])
      }
    },
  }
}

export function useAssignEmployees(tripId: string) {
  const { refreshAfterSuccess, refreshAfterStaleError } =
    useRefreshAssignments(tripId)
  return useMutation({
    mutationFn: (employeeIds: string[]) =>
      assignEmployees({ businessTripId: tripId, employeeIds }),
    onSuccess: refreshAfterSuccess,
    onError: refreshAfterStaleError,
  })
}

export function useRemoveAssignment(tripId: string) {
  const { refreshAfterSuccess, refreshAfterStaleError } =
    useRefreshAssignments(tripId)
  return useMutation({
    mutationFn: (employeeId: string) => removeAssignment(tripId, employeeId),
    onSuccess: refreshAfterSuccess,
    onError: refreshAfterStaleError,
  })
}
