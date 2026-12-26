import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parsePage, type Page } from '@/lib/page'
import {
  LEAVE_LOCATION_TYPES,
  LEAVE_TYPES,
  type EmployeeLeave,
} from '@/features/leaves/leave-types'

const dateOnly = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)

const leaveResponseSchema = z.object({
  id: z.string().min(1),
  employeeId: z.string().min(1),
  employeeNumber: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  leaveType: z.enum(LEAVE_TYPES),
  locationType: z.enum(LEAVE_LOCATION_TYPES),
  startDate: dateOnly,
  endDate: dateOnly,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export function parseLeave(data: unknown): EmployeeLeave {
  const parsed = leaveResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

export function parseLeavePage(data: unknown): Page<EmployeeLeave> {
  return parsePage(data, parseLeave)
}
