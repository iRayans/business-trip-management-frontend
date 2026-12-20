import { apiRequest } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'
import {
  parseAllowance,
  parseAssignedEmployees,
} from '@/features/assignments/assignment-schemas'
import type {
  Allowance,
  AssignedEmployees,
  AssignEmployeesRequest,
} from '@/features/assignments/assignment-types'

const BASE_PATH = '/api/v1/assignments'

export async function getAssignedEmployees(
  tripId: string,
  signal?: AbortSignal,
): Promise<AssignedEmployees> {
  return parseAssignedEmployees(
    await apiRequest(`${BASE_PATH}/${encodeURIComponent(tripId)}/employees`, {
      signal,
    }),
  )
}

/** One request for every selected employee; responds 201 with an empty body. */
export async function assignEmployees(
  body: AssignEmployeesRequest,
): Promise<void> {
  await apiRequest(BASE_PATH, { method: 'POST', body })
}

/** Removes the assignment only; responds 204 with an empty body. */
export async function removeAssignment(
  tripId: string,
  employeeId: string,
): Promise<void> {
  await apiRequest(
    `${BASE_PATH}/${encodeURIComponent(tripId)}/employees/${encodeURIComponent(employeeId)}`,
    { method: 'DELETE' },
  )
}

/**
 * When `year` is omitted the backend uses the current Gregorian year in
 * Asia/Riyadh, and the response states which year. A response for another
 * employee or year is rejected, never displayed.
 */
export async function getAllowance(
  employeeId: string,
  year?: number,
  signal?: AbortSignal,
): Promise<Allowance> {
  const query = year === undefined ? '' : `?year=${encodeURIComponent(year)}`
  const allowance = parseAllowance(
    await apiRequest(
      `/api/v1/employees/${encodeURIComponent(employeeId)}/allowance${query}`,
      { signal },
    ),
  )
  if (
    allowance.employeeId.toLowerCase() !== employeeId.toLowerCase() ||
    (year !== undefined && allowance.year !== year)
  ) {
    throw new ApiError('unknown')
  }
  return allowance
}
