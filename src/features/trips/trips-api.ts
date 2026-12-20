import { apiRequest } from '@/lib/api-client'
import type { Page } from '@/lib/page'
import { parseTrip, parseTripPage } from '@/features/trips/trip-schemas'
import type {
  Trip,
  TripPageParams,
  TripRequest,
} from '@/features/trips/trip-types'

const BASE_PATH = '/api/v1/trips'
const SORT = 'createdAt,desc'

const tripPath = (id: string) => `${BASE_PATH}/${encodeURIComponent(id)}`

export async function listTrips(
  { page, size, search, type }: TripPageParams,
  signal?: AbortSignal,
): Promise<Page<Trip>> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: SORT,
  })
  // Searching is done by the backend (partial, case-insensitive trip name).
  if (search) query.set('search', search)
  // Filtering is done by the backend; no type means every type.
  if (type) query.set('type', type)
  return parseTripPage(
    await apiRequest(`${BASE_PATH}?${query.toString()}`, { signal }),
  )
}

export async function getTrip(id: string, signal?: AbortSignal): Promise<Trip> {
  return parseTrip(await apiRequest(tripPath(id), { signal }))
}

export async function createTrip(body: TripRequest): Promise<Trip> {
  return parseTrip(await apiRequest(BASE_PATH, { method: 'POST', body }))
}

export async function updateTrip(id: string, body: TripRequest): Promise<Trip> {
  return parseTrip(await apiRequest(tripPath(id), { method: 'PUT', body }))
}

/** Responds with 204 and no body. */
export async function startTrip(
  id: string,
  actualStartDate: string,
): Promise<void> {
  await apiRequest(`${tripPath(id)}/start`, {
    method: 'PATCH',
    body: { actualStartDate },
  })
}

/** Responds with 204 and no body. */
export async function completeTrip(
  id: string,
  actualEndDate: string,
): Promise<void> {
  await apiRequest(`${tripPath(id)}/complete`, {
    method: 'PATCH',
    body: { actualEndDate },
  })
}
