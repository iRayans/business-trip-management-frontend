import { z } from 'zod'
import { ApiError } from '@/lib/api-error'
import { parsePage, type Page } from '@/lib/page'
import type { AllowanceOverviewItem } from '@/features/allowances/allowance-overview-types'

// Like the employee parser, either `isActive` or `active` is accepted (Java
// boolean naming); if neither is a boolean, parsing fails instead of guessing.
const itemSchema = z
  .object({
    employeeId: z.string().min(1),
    employeeNumber: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    isActive: z.boolean().optional(),
    active: z.boolean().optional(),
    year: z.number().int(),
    annualAllowance: z.number(),
    consumedDays: z.number(),
    remainingDays: z.number(),
  })
  .transform((value, ctx): AllowanceOverviewItem => {
    const isActive = value.isActive ?? value.active
    if (isActive === undefined) {
      ctx.addIssue({ code: 'custom', message: 'Missing active flag' })
      return z.NEVER
    }
    return {
      employeeId: value.employeeId,
      employeeNumber: value.employeeNumber,
      firstName: value.firstName,
      lastName: value.lastName,
      isActive,
      year: value.year,
      annualAllowance: value.annualAllowance,
      consumedDays: value.consumedDays,
      remainingDays: value.remainingDays,
    }
  })

function parseItem(data: unknown): AllowanceOverviewItem {
  const parsed = itemSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}

/** A malformed body is an error, never an empty or full-balance table. */
export function parseAllowanceOverviewPage(
  data: unknown,
): Page<AllowanceOverviewItem> {
  return parsePage(data, parseItem)
}
