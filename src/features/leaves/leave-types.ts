import type { PageParams } from '@/lib/page'

// Enum values are sent to and received from the backend unchanged.
export const LEAVE_TYPES = ['CASUAL', 'REGULAR', 'SICK', 'ORDINARY'] as const
export type LeaveType = (typeof LEAVE_TYPES)[number]

export const LEAVE_LOCATION_TYPES = ['DOMESTIC', 'INTERNATIONAL'] as const
export type LeaveLocationType = (typeof LEAVE_LOCATION_TYPES)[number]

/** An employee leave. Dates are date-only `YYYY-MM-DD` strings. */
export interface EmployeeLeave {
  id: string
  employeeId: string
  /** Always a string: leading zeros must be preserved. */
  employeeNumber: string
  firstName: string
  lastName: string
  leaveType: LeaveType
  locationType: LeaveLocationType
  startDate: string
  endDate: string
  createdAt?: string
  updatedAt?: string
}

/** Other employees on leave in a date range; the count is the backend's distinct employees. */
export interface OtherEmployeesOnLeave {
  employeeCount: number
  leaves: EmployeeLeave[]
}

export type LeaveStatisticsPeriodKey =
  'currentlyOnLeave' | 'nextWeek' | 'nextMonth'

/** Body of GET /api/v1/employee-leaves/statistics; the backend computes the periods. */
export type LeaveStatistics = Record<
  LeaveStatisticsPeriodKey,
  OtherEmployeesOnLeave
>

/** Body of POST /api/v1/employee-leaves and PUT /api/v1/employee-leaves/{id}. */
export interface EmployeeLeaveRequest {
  employeeId: string
  leaveType: LeaveType
  locationType: LeaveLocationType
  startDate: string
  endDate: string
}

/** The employee picked in the form; kept whole so it stays visible while the list is searched. */
export interface LeaveEmployeeOption {
  employeeId: string
  employeeNumber: string
  employeeName: string
}

export type LeavePageParams = PageParams
