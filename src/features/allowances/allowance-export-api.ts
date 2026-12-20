import { apiDownload } from '@/lib/api-client'

/** All employees for the year, regardless of any pagination on screen. */
export async function exportAllowances(
  year: number,
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string }> {
  const query = new URLSearchParams({ year: String(year) })
  const blob = await apiDownload(
    `/api/v1/employees/allowances/export?${query.toString()}`,
    { signal },
  )
  return { blob, filename: `annual-allowance-${year}.xlsx` }
}
