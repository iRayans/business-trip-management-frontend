import type { Page, PageParams } from '@/lib/page'
import type { Trip } from '@/features/trips/trip-types'

export const EMPLOYEE_TYPES = ['CIVILIAN', 'MILITARY'] as const
export type EmployeeType = (typeof EMPLOYEE_TYPES)[number]

export interface Employee {
  /** UUID string. */
  id: string
  /** Always a string: leading zeros must be preserved. */
  employeeNumber: string
  firstName: string
  lastName: string
  /** Always a string: leading zeros must be preserved. */
  phoneNumber: string
  employeeType: EmployeeType
  isActive: boolean
  createdAt: string | undefined
  updatedAt: string | undefined
}

export interface CreateEmployeeRequest {
  employeeNumber: string
  firstName: string
  lastName: string
  phoneNumber: string
  employeeType: EmployeeType
}

/** PUT replaces all editable fields. The employee number is immutable and not sent. */
export interface UpdateEmployeeRequest {
  firstName: string
  lastName: string
  phoneNumber: string
  employeeType: EmployeeType
  isActive: boolean
}

export type EmployeePage = Page<Employee>

export type EmployeePageParams = PageParams & {
  /** Optional server-side name search; omitted when empty. */
  search?: string
}

/** Response of GET /api/v1/employees/{id}/trips: every assigned trip, any status. */
export interface EmployeeTripHistory {
  employeeId: string
  trips: Page<Trip>
}
