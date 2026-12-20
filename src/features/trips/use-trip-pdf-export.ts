import { useEffect, useRef, useState } from 'react'
import { saveBlob } from '@/lib/download'
import { exportTripPdf } from '@/features/trips/trip-export-api'

/**
 * One-off download state (not cached server state). Only one export runs at a
 * time: the ref blocks a second click before the disabled state has rendered.
 */
export function useTripPdfExport() {
  const [exportingId, setExportingId] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const exportPdf = async (trip: {
    id: string
    decisionNumber: string | null
  }) => {
    if (inFlight.current) return
    inFlight.current = true
    setExportingId(trip.id)
    setError(null)
    try {
      const { blob, filename } = await exportTripPdf(trip)
      saveBlob(blob, filename)
    } catch (caught) {
      if (mounted.current) setError(caught)
    } finally {
      inFlight.current = false
      if (mounted.current) setExportingId(null)
    }
  }

  return {
    exportingId,
    isExporting: exportingId !== null,
    error,
    clearError: () => setError(null),
    exportPdf,
  }
}
