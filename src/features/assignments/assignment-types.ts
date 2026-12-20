import type { Employee } from '@/features/employees/employee-types'
import type { Trip } from '@/features/trips/trip-types'

/** Response of GET /api/v1/assignments/{tripId}/employees (not paginated). */
export interface AssignedEmployees {
  trip: Trip
  employees: Employee[]
}

/** POST /api/v1/assignments: all employee ids are assigned in one transaction. */
export interface AssignEmployeesRequest {
  businessTripId: string
  employeeIds: string[]
}

/**
 * Backend-provided annual allowance. Every figure comes from the server; the
 * frontend never derives allowance, consumption or reservations itself.
 * `remainingDays` can be zero or negative.
 */
export interface Allowance {
  employeeId: string
  /** Gregorian year. */
  year: number
  annualAllowance: number
  consumedDays: number
  remainingDays: number
}
