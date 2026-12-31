import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import type { DashboardSummary } from '@/features/dashboard/dashboard-types'

const count = z.number().int().nonnegative()

const dashboardSummarySchema = z.object({
  year: z.number().int(),
  totalEmployees: count,
  activeEmployees: count,
  inactiveEmployees: count,
  availableEmployees: count,
  employeesOnLeave: count,
  employeesOnTrip: count,
  scheduledTrips: count,
  ongoingTrips: count,
  completedTrips: count,
  exhaustedAllowance: count,
  exceededAllowance: count,
})

/** A malformed body is an error, never a dashboard of zeros. */
export function parseDashboardSummary(data: unknown): DashboardSummary {
  const parsed = dashboardSummarySchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}
