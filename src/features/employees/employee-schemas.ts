import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parsePage } from '@/lib/page'
import { EMPLOYEE_TYPES } from '@/features/employees/employee-types'
import type {
  Employee,
  EmployeePage,
  EmployeeTripHistory,
} from '@/features/employees/employee-types'
import { parseTripPage } from '@/features/trips/trip-schemas'

// UNVERIFIED against a real response: whether the active flag is serialized as
// `isActive` or `active` (Java boolean naming), so either is accepted. If
// neither is a boolean, parsing fails instead of guessing.
const employeeResponseSchema = z
  .object({
    id: z.string().min(1),
    employeeNumber: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phoneNumber: z.string(),
    employeeType: z.enum(EMPLOYEE_TYPES),
    isActive: z.boolean().optional(),
    active: z.boolean().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .transform((value, ctx): Employee => {
    const isActive = value.isActive ?? value.active
    if (isActive === undefined) {
      ctx.addIssue({ code: 'custom', message: 'Missing active flag' })
      return z.NEVER
    }
    return {
      id: value.id,
      employeeNumber: value.employeeNumber,
      firstName: value.firstName,
      lastName: value.lastName,
      phoneNumber: value.phoneNumber,
      employeeType: value.employeeType,
      isActive,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
    }
  })

export function parseEmployee(data: unknown): Employee {
  const parsed = employeeResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

export function parseEmployeePage(data: unknown): EmployeePage {
  return parsePage(data, parseEmployee)
}

const tripHistoryEnvelopeSchema = z.object({
  employeeId: z.string().min(1),
  businessTripDto: z.unknown(),
})

/** The page metadata is nested under `businessTripDto`; it goes to the shared page parser. */
export function parseEmployeeTripHistory(data: unknown): EmployeeTripHistory {
  const envelope = tripHistoryEnvelopeSchema.safeParse(data)
  if (!envelope.success) throw new ApiError('unknown')
  return {
    employeeId: envelope.data.employeeId,
    trips: parseTripPage(envelope.data.businessTripDto),
  }
}
