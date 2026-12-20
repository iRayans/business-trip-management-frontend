import { apiRequest } from '@/lib/api-client'
import { parseDashboardSummary } from '@/features/dashboard/dashboard-schemas'
import type { DashboardSummary } from '@/features/dashboard/dashboard-types'

/**
 * The `year` parameter is omitted on purpose: the backend then uses the
 * current Gregorian year in Asia/Riyadh, and the response states which year.
 */
export async function getDashboardSummary(
  signal?: AbortSignal,
): Promise<DashboardSummary> {
  return parseDashboardSummary(
    await apiRequest('/api/v1/dashboard/summary', { signal }),
  )
}
