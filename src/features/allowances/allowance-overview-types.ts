/**
 * One row of GET /api/v1/employees/allowances. Every figure is computed by the
 * backend; the frontend never derives or adjusts them. `remainingDays` can be
 * zero or negative.
 */
export interface AllowanceOverviewItem {
  employeeId: string
  /** Always a string: leading zeros and prefixes must be preserved. */
  employeeNumber: string
  firstName: string
  lastName: string
  isActive: boolean
  /** Gregorian year the figures belong to. */
  year: number
  annualAllowance: number
  consumedDays: number
  remainingDays: number
}
