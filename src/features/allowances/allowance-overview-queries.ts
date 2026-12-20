import { useQuery } from '@tanstack/react-query'
import type { PageParams } from '@/lib/page'
import { getAllowanceOverview } from '@/features/allowances/allowance-overview-api'
import { allowanceKeys } from '@/features/employees/employee-queries'

export function useAllowanceOverview(year: number, params: PageParams) {
  return useQuery({
    queryKey: allowanceKeys.overview(year, params),
    queryFn: ({ signal }) => getAllowanceOverview(year, params, signal),
    // Server-computed figures are never reused from an earlier moment.
    gcTime: 0,
    // Keep the previous page while the next loads, but never another year's.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === year ? previousData : undefined,
  })
}
