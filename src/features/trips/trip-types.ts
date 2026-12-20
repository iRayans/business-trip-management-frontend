import type { PageParams } from '@/lib/page'

export const TRIP_TYPES = ['DOMESTIC', 'INTERNATIONAL'] as const
export type TripType = (typeof TRIP_TYPES)[number]

export const TRIP_STATUSES = [
  'SCHEDULED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const
export type TripStatus = (typeof TRIP_STATUSES)[number]

export interface Trip {
  /** UUID string. */
  id: string
  name: string
  /** Digits only, always a string so leading zeros are preserved. Null if the backend returns none. */
  decisionNumber: string | null
  destination: string
  type: TripType
  status: TripStatus
  purpose: string | null
  /** Date-only `YYYY-MM-DD` strings, never converted through timestamps. */
  startDate: string | null
  endDate: string | null
  actualStartDate: string | null
  actualEndDate: string | null
  createdAt?: string | undefined
  updatedAt?: string | undefined
}

export type TripPageParams = PageParams & {
  /** Optional server-side trip-name search; omitted when empty. */
  search?: string
  /** Optional server-side type filter; omitted means every type. */
  type?: TripType
}

/**
 * Editable fields of a scheduled trip. The actual dates are deliberately not
 * part of this request: they are only set through the lifecycle endpoints.
 */
export interface TripRequest {
  name: string
  /** Required, digits only, at most 50 characters; a string so leading zeros survive. */
  decisionNumber: string
  destination: string
  type: TripType
  purpose: string | null
  startDate: string | null
  endDate: string | null
}
