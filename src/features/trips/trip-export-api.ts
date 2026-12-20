import { apiDownloadFile } from '@/lib/api-client'
import { filenameFromContentDisposition } from '@/lib/download'

/**
 * PDF report of one completed trip; generated and formatted by the backend.
 * The name comes from `Content-Disposition` when readable, otherwise from the
 * decision number (or the trip id if the trip has none).
 */
export async function exportTripPdf(
  trip: { id: string; decisionNumber: string | null },
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string }> {
  const { blob, contentDisposition } = await apiDownloadFile(
    `/api/v1/trips/${encodeURIComponent(trip.id)}/export/pdf`,
    { signal },
  )
  return {
    blob,
    filename:
      filenameFromContentDisposition(contentDisposition) ??
      `business-trip-${trip.decisionNumber ?? trip.id}.pdf`,
  }
}
