import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'
import { isValidDateOnly } from '@/lib/dates'
import type { Page } from '@/lib/page'
import { parseLeave, parseLeavePage } from '@/features/leaves/leave-schemas'
import type {
  EmployeeLeave,
  EmployeeLeaveRequest,
  LeavePageParams,
  LeaveStatistics,
  OtherEmployeesOnLeave,
} from '@/features/leaves/leave-types'

const BASE_PATH = '/api/v1/employee-leaves'

const statisticsPeriodSchema = z.object({
  employeeCount: z.number().int().nonnegative(),
  leaves: z.array(z.unknown()),
})

/** Leave counts and records for the current moment, next week and next month. */
export async function getLeaveStatistics(
  signal?: AbortSignal,
): Promise<LeaveStatistics> {
  const data = await apiRequest(`${BASE_PATH}/statistics`, { signal })
  const body = z
    .object({
      currentlyOnLeave: statisticsPeriodSchema,
      nextWeek: statisticsPeriodSchema,
      nextMonth: statisticsPeriodSchema,
    })
    .safeParse(data)
  if (!body.success) throw new ApiError('unknown')
  const period = ({
    employeeCount,
    leaves,
  }: z.infer<typeof statisticsPeriodSchema>) => ({
    employeeCount,
    leaves: leaves.map(parseLeave),
  })
  return {
    currentlyOnLeave: period(body.data.currentlyOnLeave),
    nextWeek: period(body.data.nextWeek),
    nextMonth: period(body.data.nextMonth),
  }
}

interface LeaveOverlapQuery {
  employeeId: string
  startDate: string
  endDate: string
  /** Only when editing: the leave being edited must not conflict with itself. */
  excludeLeaveId?: string
}

/** Leaves of the employee that overlap the range; an empty array means none. */
export async function listLeaveOverlaps(
  { employeeId, startDate, endDate, excludeLeaveId }: LeaveOverlapQuery,
  signal?: AbortSignal,
): Promise<EmployeeLeave[]> {
  const query = new URLSearchParams({ employeeId, startDate, endDate })
  if (excludeLeaveId) query.set('excludeLeaveId', excludeLeaveId)
  const data = await apiRequest(`${BASE_PATH}/overlaps?${query.toString()}`, {
    signal,
  })
  // Anything but an array is a failed check, never "no overlaps".
  const list = z.array(z.unknown()).safeParse(data)
  if (!list.success) throw new ApiError('unknown')
  return list.data.map(parseLeave)
}

/**
 * Other employees whose leaves overlap the range. `employeeCount` is the
 * backend's count of distinct employees and is used as is. `excludeLeaveId` is
 * deliberately not sent.
 */
export async function listOtherEmployeesOnLeave(
  {
    employeeId,
    startDate,
    endDate,
  }: Pick<LeaveOverlapQuery, 'employeeId' | 'startDate' | 'endDate'>,
  signal?: AbortSignal,
): Promise<OtherEmployeesOnLeave> {
  const query = new URLSearchParams({ employeeId, startDate, endDate })
  const data = await apiRequest(
    `${BASE_PATH}/other-employees-on-leave?${query.toString()}`,
    { signal },
  )
  // Anything else is a failed check, never "nobody is on leave".
  const body = z
    .object({
      employeeCount: z.number().int().nonnegative(),
      leaves: z.array(z.unknown()),
    })
    .safeParse(data)
  if (!body.success) throw new ApiError('unknown')
  return {
    employeeCount: body.data.employeeCount,
    leaves: body.data.leaves.map(parseLeave),
  }
}

/**
 * Months (as `YYYY-MM-DD` dates, the first day of each month) in which the
 * employee has overtime within the range. `excludeLeaveId` is deliberately not
 * sent: overtime does not depend on which leave is being edited.
 */
export async function listLeaveOvertimeConflicts(
  {
    employeeId,
    startDate,
    endDate,
  }: Pick<LeaveOverlapQuery, 'employeeId' | 'startDate' | 'endDate'>,
  signal?: AbortSignal,
): Promise<string[]> {
  const query = new URLSearchParams({ employeeId, startDate, endDate })
  const data = await apiRequest(
    `${BASE_PATH}/overtime-conflicts?${query.toString()}`,
    { signal },
  )
  // Anything but an array of real dates is a failed check, never "no conflicts".
  const list = z.array(z.string().refine(isValidDateOnly)).safeParse(data)
  if (!list.success) throw new ApiError('unknown')
  return list.data
}

const leavePath = (id: string) => `${BASE_PATH}/${encodeURIComponent(id)}`

/** No sort or filter is sent: none is part of the confirmed contract. */
export async function listLeaves(
  { page, size }: LeavePageParams,
  signal?: AbortSignal,
): Promise<Page<EmployeeLeave>> {
  const query = new URLSearchParams({ page: String(page), size: String(size) })
  return parseLeavePage(
    await apiRequest(`${BASE_PATH}?${query.toString()}`, { signal }),
  )
}

export async function getLeave(
  id: string,
  signal?: AbortSignal,
): Promise<EmployeeLeave> {
  return parseLeave(await apiRequest(leavePath(id), { signal }))
}

/** The response body is not used: the list is refetched after the change. */
export async function createLeave(body: EmployeeLeaveRequest): Promise<void> {
  await apiRequest(BASE_PATH, { method: 'POST', body })
}

export async function updateLeave(
  id: string,
  body: EmployeeLeaveRequest,
): Promise<void> {
  await apiRequest(leavePath(id), { method: 'PUT', body })
}

/** Responds with no body. */
export async function deleteLeave(id: string): Promise<void> {
  await apiRequest(leavePath(id), { method: 'DELETE' })
}
