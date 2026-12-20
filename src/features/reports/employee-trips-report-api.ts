import { apiDownloadFile } from '@/lib/api-client'
import { filenameFromContentDisposition } from '@/lib/download'
import type { TripType } from '@/features/trips/trip-types'

export interface EmployeeTripsReportRequest {
  /** One or more employee UUIDs. */
  employeeIds: string[]
  /** Gregorian year; null means every year. */
  year: number | null
  /** Null means every trip type. */
  type: TripType | null
}

const FALLBACK_FILENAME = 'employee-trips.pdf'

/**
 * One PDF for every selected employee; all calculations and formatting are done
 * by the backend. The name comes from `Content-Disposition` when readable.
 */
export async function exportEmployeeTripsReport(
  body: EmployeeTripsReportRequest,
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string }> {
  const { blob, contentDisposition } = await apiDownloadFile(
    '/api/v1/employees/trips/export/pdf',
    { body, signal },
  )
  return {
    blob,
    filename:
      filenameFromContentDisposition(contentDisposition) ?? FALLBACK_FILENAME,
  }
}
