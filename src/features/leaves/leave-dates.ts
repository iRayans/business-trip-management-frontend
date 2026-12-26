import { isValidDateOnly } from '@/lib/dates'
import type { EmployeeLeave } from '@/features/leaves/leave-types'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Calendar days from `startDate` to `endDate`, both included (a same-day leave
 * is 1 day). Date-only values are read as UTC midnights, so no timezone or
 * daylight-saving shift can change the result.
 */
export function countLeaveDays(startDate: string, endDate: string): number {
  if (!isValidDateOnly(startDate) || !isValidDateOnly(endDate)) return 0
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const end = Date.parse(`${endDate}T00:00:00Z`)
  return Math.round((end - start) / DAY_MS) + 1
}

export interface EmployeeLeaveGroup {
  /** Any one of the employee's leaves; used for the name and number. */
  employee: EmployeeLeave
  leaves: EmployeeLeave[]
}

/** Leaves grouped by employee, in the order the backend returned them. */
export function groupByEmployee(leaves: EmployeeLeave[]): EmployeeLeaveGroup[] {
  const groups = new Map<string, EmployeeLeaveGroup>()
  for (const leave of leaves) {
    const group = groups.get(leave.employeeId)
    if (group) group.leaves.push(leave)
    else groups.set(leave.employeeId, { employee: leave, leaves: [leave] })
  }
  return [...groups.values()]
}

export function getLeaveEmployeeName(
  leave: Pick<EmployeeLeave, 'firstName' | 'lastName'>,
): string {
  return `${leave.firstName} ${leave.lastName}`.trim()
}
