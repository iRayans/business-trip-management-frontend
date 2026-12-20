import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parseEmployee } from '@/features/employees/employee-schemas'
import type {
  Allowance,
  AssignedEmployees,
} from '@/features/assignments/assignment-types'
import { parseTrip } from '@/features/trips/trip-schemas'

const assignedEnvelopeSchema = z.object({
  businessTripResponseDto: z.unknown(),
  employees: z.array(z.unknown()),
})

const allowanceSchema = z.object({
  employeeId: z.string().min(1),
  year: z.number().int(),
  annualAllowance: z.number(),
  consumedDays: z.number(),
  remainingDays: z.number(),
})

/** Reuses the existing trip and employee parsers; anything else is rejected. */
export function parseAssignedEmployees(data: unknown): AssignedEmployees {
  const envelope = assignedEnvelopeSchema.safeParse(data)
  if (!envelope.success) throw new ApiError('unknown')
  return {
    trip: parseTrip(envelope.data.businessTripResponseDto),
    employees: envelope.data.employees.map(parseEmployee),
  }
}

/** A malformed body is an error, never zero consumption or a full balance. */
export function parseAllowance(data: unknown): Allowance {
  const parsed = allowanceSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}
