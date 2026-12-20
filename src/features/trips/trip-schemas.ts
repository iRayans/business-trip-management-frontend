import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parsePage, type Page } from '@/lib/page'
import {
  TRIP_STATUSES,
  TRIP_TYPES,
  type Trip,
} from '@/features/trips/trip-types'

// Optional/nullable members are normalised to null so the UI sees one shape.
const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null)

const tripResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  decisionNumber: nullableString,
  destination: z.string(),
  type: z.enum(TRIP_TYPES),
  status: z.enum(TRIP_STATUSES),
  purpose: nullableString,
  startDate: nullableString,
  endDate: nullableString,
  actualStartDate: nullableString,
  actualEndDate: nullableString,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export function parseTrip(data: unknown): Trip {
  const parsed = tripResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

export function parseTripPage(data: unknown): Page<Trip> {
  return parsePage(data, parseTrip)
}
