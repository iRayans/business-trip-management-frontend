import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { PageParams } from '@/lib/page'
import {
  createEmployee,
  getEmployee,
  getEmployeeLeaveSummary,
  getEmployeeTrips,
  listEmployees,
  updateEmployee,
} from '@/features/employees/employees-api'
import type {
  CreateEmployeeRequest,
  EmployeePageParams,
  UpdateEmployeeRequest,
} from '@/features/employees/employee-types'

export const employeeKeys = {
  all: ['employees'] as const,
  list: ({ page, size, search }: EmployeePageParams) =>
    ['employees', 'list', { page, size, search: search ?? '' }] as const,
  detail: (id: string) => ['employees', 'detail', id] as const,
  /** Every employee's trip history; invalidated after any trip or assignment change. */
  tripsAll: ['employees', 'trips'] as const,
  trips: (id: string, { page, size }: PageParams) =>
    ['employees', 'trips', id, { page, size }] as const,
  /** Every employee's leave summary; invalidated after any leave change. */
  leaveSummaryAll: ['employees', 'leaveSummary'] as const,
  leaveSummary: (id: string, year: number) =>
    ['employees', 'leaveSummary', id, year] as const,
}

/**
 * Annual allowance is server-computed, so it is never reused across changes.
 * Defined here (not with the assignment hooks) so trip mutations can invalidate
 * it without a circular import.
 */
export const allowanceKeys = {
  all: ['allowance'] as const,
  /** No year = "current": the backend's default year (the year parameter is omitted). */
  employee: (employeeId: string, year?: number) =>
    ['allowance', 'employee', employeeId, year ?? 'current'] as const,
  /** Paginated overview of every employee's allowance for one year. */
  overview: (year: number, { page, size }: PageParams) =>
    ['allowance', 'overview', year, { page, size }] as const,
}

export function useEmployeesPage(params: EmployeePageParams) {
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: ({ signal }) => listEmployees(params, signal),
    // Keep showing the previous page while the next one loads.
    placeholderData: keepPreviousData,
  })
}

/** Always refetches on mount so edits start from the latest server state. */
export function useEmployee(id: string) {
  return useQuery({
    queryKey: employeeKeys.detail(id),
    queryFn: ({ signal }) => getEmployee(id, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/** Paginated history of every assigned trip, regardless of status. */
export function useEmployeeTrips(employeeId: string, params: PageParams) {
  return useQuery({
    queryKey: employeeKeys.trips(employeeId, params),
    queryFn: ({ signal }) => getEmployeeTrips(employeeId, params, signal),
    // Keep the previous page while the next loads, but never another employee's.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === employeeId ? previousData : undefined,
  })
}

/** Server-computed for one employee and Gregorian year; never reused across changes. */
export function useEmployeeLeaveSummary(employeeId: string, year: number) {
  return useQuery({
    queryKey: employeeKeys.leaveSummary(employeeId, year),
    queryFn: ({ signal }) => getEmployeeLeaveSummary(employeeId, year, signal),
    gcTime: 0,
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateEmployeeRequest) => createEmployee(body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  })
}

export function useUpdateEmployee(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateEmployeeRequest) => updateEmployee(id, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  })
}

/**
 * Activation/deactivation uses the same PUT endpoint. The latest employee is
 * fetched first so every other editable field is sent back unchanged.
 */
export function useSetEmployeeActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const latest = await getEmployee(id)
      return updateEmployee(id, {
        firstName: latest.firstName,
        lastName: latest.lastName,
        phoneNumber: latest.phoneNumber,
        employeeType: latest.employeeType,
        isActive,
      })
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  })
}
