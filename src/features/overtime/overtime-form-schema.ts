import type { TFunction } from 'i18next'
import { z } from 'zod'
import {
  OVERTIME_MONTHS,
  type OvertimeMonth,
} from '@/features/overtime/overtime-periods'
import type {
  EligibleEmployee,
  OvertimeBatchRequest,
} from '@/features/overtime/overtime-types'

/** Messages are resolved through `t` so every validation text comes from ar.json. */
export function createOvertimeFormSchema(t: TFunction) {
  const required = t('validation.required')
  return z.object({
    // The whole picked row is kept so it stays visible while the list is searched.
    employee: z.custom<EligibleEmployee>(
      (value) => typeof value === 'object' && value !== null,
      { error: required },
    ),
    year: z
      .number({ error: required })
      .int({ error: required })
      .positive({ error: required }),
    // One to twelve distinct months; editing a record uses exactly one.
    months: z
      .array(z.literal(OVERTIME_MONTHS), { error: required })
      .min(1, { error: required })
      .max(OVERTIME_MONTHS.length, { error: required }),
  })
}

export type OvertimeFormSchema = ReturnType<typeof createOvertimeFormSchema>
export type OvertimeFormInput = z.input<OvertimeFormSchema>
export type OvertimeFormValues = z.output<OvertimeFormSchema>

/** Months in calendar order, without repeats. */
function normalizeMonths(months: readonly OvertimeMonth[]): OvertimeMonth[] {
  return OVERTIME_MONTHS.filter((month) => months.includes(month))
}

export function toOvertimeBatchRequest(
  values: OvertimeFormValues,
): OvertimeBatchRequest {
  return {
    employeeId: values.employee.employeeId,
    year: values.year,
    months: normalizeMonths(values.months),
  }
}
