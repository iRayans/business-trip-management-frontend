import { apiRequest } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'
import type { Page } from '@/lib/page'
import {
  parseEmployee,
  parseEmployeeLeaveSummary,
  parseEmployeePage,
  parseEmployeeTripHistory,
} from '@/features/employees/employee-schemas'
import type {
  CreateEmployeeRequest,
  Employee,
  EmployeeLeaveSummary,
  EmployeePage,
  EmployeePageParams,
  UpdateEmployeeRequest,
} from '@/features/employees/employee-types'
import type { Trip } from '@/features/trips/trip-types'

const BASE_PATH = '/api/v1/employees'
const SORT = 'employeeNumber,asc'

export async function listEmployees(
  { page, size, search }: EmployeePageParams,
  signal?: AbortSignal,
): Promise<EmployeePage> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: SORT,
  })
  // Searching is done by the backend (partial first, last or full name).
  if (search) query.set('search', search)
  return parseEmployeePage(
    await apiRequest(`${BASE_PATH}?${query.toString()}`, { signal }),
  )
}

export async function getEmployee(
  id: string,
  signal?: AbortSignal,
): Promise<Employee> {
  return parseEmployee(
    await apiRequest(`${BASE_PATH}/${encodeURIComponent(id)}`, { signal }),
  )
}

/**
 * Every assigned trip, regardless of status. No sort or filter is sent: the
 * sort field is unconfirmed and the endpoint does not filter by year.
 */
export async function getEmployeeTrips(
  employeeId: string,
  { page, size }: EmployeePageParams,
  signal?: AbortSignal,
): Promise<Page<Trip>> {
  const query = new URLSearchParams({ page: String(page), size: String(size) })
  const history = parseEmployeeTripHistory(
    await apiRequest(
      `${BASE_PATH}/${encodeURIComponent(employeeId)}/trips?${query.toString()}`,
      { signal },
    ),
  )
  // Never show another employee's trips.
  if (history.employeeId.toLowerCase() !== employeeId.toLowerCase()) {
    throw new ApiError('unknown')
  }
  return history.trips
}

/**
 * The response states its year; one for another year than requested is
 * rejected, never displayed.
 */
export async function getEmployeeLeaveSummary(
  employeeId: string,
  year: number,
  signal?: AbortSignal,
): Promise<EmployeeLeaveSummary> {
  const summary = parseEmployeeLeaveSummary(
    await apiRequest(
      `/api/v1/employee-leaves/${encodeURIComponent(employeeId)}/leaves/summary?year=${encodeURIComponent(year)}`,
      { signal },
    ),
  )
  if (summary.year !== year) throw new ApiError('unknown')
  return summary
}

export async function createEmployee(
  body: CreateEmployeeRequest,
): Promise<Employee> {
  return parseEmployee(await apiRequest(BASE_PATH, { method: 'POST', body }))
}

export async function updateEmployee(
  id: string,
  body: UpdateEmployeeRequest,
): Promise<Employee> {
  return parseEmployee(
    await apiRequest(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body,
    }),
  )
}
