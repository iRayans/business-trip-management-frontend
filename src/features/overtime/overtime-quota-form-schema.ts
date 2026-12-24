import type { TFunction } from 'i18next'
import { z } from 'zod'
import { OVERTIME_MONTHS } from '@/features/overtime/overtime-periods'
import type { OvertimeQuotaRequest } from '@/features/overtime/overtime-types'

/** Digits only: whole, non-negative numbers (Western digits, as displayed). */
export const SEAT_PATTERN = /^[0-9]{1,6}$/

/** A typed seat count; invalid text counts as zero while the user is still typing. */
export function parseSeats(value: string | undefined): number {
  const trimmed = (value ?? '').trim()
  return SEAT_PATTERN.test(trimmed) ? Number(trimmed) : 0
}

/**
 * Form for a new annual plan. `minimums` is the number of seats already used
 * in each month (January first); a month cannot be given fewer seats than that.
 * Messages are resolved through `t` so every text comes from ar.json.
 */
export function createOvertimeQuotaFormSchema(
  t: TFunction,
  minimums: readonly number[],
) {
  const required = t('validation.required')
  const invalid = t('overtime.errors.invalidInput')
  const seats = z
    .string()
    .trim()
    .min(1, { error: required })
    .regex(SEAT_PATTERN, { error: invalid })
    .transform(Number)

  return z
    .object({
      totalSeats: seats,
      allocations: z.array(seats).length(OVERTIME_MONTHS.length),
    })
    .superRefine((values, ctx) => {
      const allocated = values.allocations.reduce((sum, seat) => sum + seat, 0)
      if (allocated > values.totalSeats) {
        ctx.addIssue({
          code: 'custom',
          path: ['totalSeats'],
          message: t('overtime.errors.annualQuotaExceeded'),
        })
      }
      values.allocations.forEach((seat, index) => {
        if (seat < (minimums[index] ?? 0)) {
          ctx.addIssue({
            code: 'custom',
            path: ['allocations', index],
            message: t('overtime.errors.quotaBelowUsage'),
          })
        }
      })
    })
}

export type OvertimeQuotaFormSchema = ReturnType<
  typeof createOvertimeQuotaFormSchema
>
export type OvertimeQuotaFormInput = z.input<OvertimeQuotaFormSchema>
export type OvertimeQuotaFormValues = z.output<OvertimeQuotaFormSchema>

export function toOvertimeQuotaRequest(
  year: number,
  values: OvertimeQuotaFormValues,
): OvertimeQuotaRequest {
  return {
    year,
    totalSeats: values.totalSeats,
    allocations: values.allocations,
  }
}
