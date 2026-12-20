import { apiRequest } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'
import type { Page, PageParams } from '@/lib/page'
import { parseAllowanceOverviewPage } from '@/features/allowances/allowance-overview-schemas'
import type { AllowanceOverviewItem } from '@/features/allowances/allowance-overview-types'

/**
 * No sort or filter is sent: none is supported yet. A row for another year
 * than the one requested is rejected, never displayed.
 */
export async function getAllowanceOverview(
  year: number,
  { page, size }: PageParams,
  signal?: AbortSignal,
): Promise<Page<AllowanceOverviewItem>> {
  const query = new URLSearchParams({
    year: String(year),
    page: String(page),
    size: String(size),
  })
  const result = parseAllowanceOverviewPage(
    await apiRequest(`/api/v1/employees/allowances?${query.toString()}`, {
      signal,
    }),
  )
  if (result.content.some((item) => item.year !== year)) {
    throw new ApiError('unknown')
  }
  return result
}
