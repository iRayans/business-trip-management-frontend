/**
 * Response of GET /api/v1/dashboard/summary. Every figure is computed by the
 * backend; the frontend never derives, sums or adjusts them.
 *
 * - Employee counts do not depend on `year`.
 * - `availableEmployees`, `employeesOnLeave` and `employeesOnTrip` describe
 *   today's availability of active employees, whatever the year.
 * - Trip counts follow the backend's provisional MVP reporting policy
 *   (registration year and current status).
 * - Allowance counts include active and inactive employees.
 */
export interface DashboardSummary {
  /** The Gregorian year the backend used (its Asia/Riyadh default when none is sent). */
  year: number
  totalEmployees: number
  activeEmployees: number
  inactiveEmployees: number
  availableEmployees: number
  employeesOnLeave: number
  employeesOnTrip: number
  scheduledTrips: number
  ongoingTrips: number
  completedTrips: number
  /** Employees with exactly zero remaining allowance days. */
  exhaustedAllowance: number
  /** Employees with negative remaining allowance days. */
  exceededAllowance: number
}
