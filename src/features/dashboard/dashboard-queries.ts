import { useQuery } from '@tanstack/react-query'
import { getDashboardSummary } from '@/features/dashboard/dashboard-api'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: () => ['dashboard', 'summary'] as const,
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: ({ signal }) => getDashboardSummary(signal),
    // Server-computed counts are never shown from an earlier visit; they are
    // refetched whenever the dashboard is opened.
    gcTime: 0,
  })
}
