import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parsePage, type Page } from '@/lib/page'
import { OVERTIME_MONTHS } from '@/features/overtime/overtime-periods'
import type {
  EligibleEmployee,
  OvertimeQuota,
  OvertimeRecord,
} from '@/features/overtime/overtime-types'

const overtimeResponseSchema = z.object({
  id: z.string().min(1),
  employeeId: z.string().min(1),
  employeeNumber: z.string(),
  employeeName: z.string(),
  year: z.number().int(),
  month: z.literal(OVERTIME_MONTHS),
})

const eligibleEmployeeResponseSchema = z.object({
  employeeId: z.string().min(1),
  employeeNumber: z.string(),
  employeeName: z.string(),
})

export function parseOvertime(data: unknown): OvertimeRecord {
  const parsed = overtimeResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

export function parseOvertimePage(data: unknown): Page<OvertimeRecord> {
  return parsePage(data, parseOvertime)
}

function parseEligibleEmployee(data: unknown): EligibleEmployee {
  const parsed = eligibleEmployeeResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

export function parseEligibleEmployeePage(
  data: unknown,
): Page<EligibleEmployee> {
  return parsePage(data, parseEligibleEmployee)
}

const quotaMonthResponseSchema = z.object({
  month: z.literal(OVERTIME_MONTHS),
  allocatedSeats: z.number().int(),
  usedSeats: z.number().int(),
  remainingSeats: z.number().int(),
})

const quotaResponseSchema = z.object({
  year: z.number().int(),
  configured: z.boolean(),
  totalSeats: z.number().int(),
  unallocatedSeats: z.number().int(),
  usedSeats: z.number().int(),
  months: z.array(quotaMonthResponseSchema),
})

export function parseOvertimeQuota(data: unknown): OvertimeQuota {
  const parsed = quotaResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}
