import type { TFunction } from 'i18next'
import { z } from 'zod'
import { isValidDateOnly } from '@/lib/dates'
import {
  LEAVE_LOCATION_TYPES,
  LEAVE_TYPES,
  type EmployeeLeaveRequest,
  type LeaveEmployeeOption,
} from '@/features/leaves/leave-types'

/** Messages are resolved through `t` so every validation text comes from ar.json. */
export function createLeaveFormSchema(t: TFunction) {
  const required = t('validation.required')
  // Required, and a real calendar date (the empty string is "not filled in").
  const requiredDate = z
    .string()
    .min(1, { error: required })
    .refine(isValidDateOnly, { error: t('validation.invalidDate') })

  return z
    .object({
      employee: z.custom<LeaveEmployeeOption>(
        (value) => typeof value === 'object' && value !== null,
        { error: required },
      ),
      leaveType: z.enum(LEAVE_TYPES, { error: required }),
      locationType: z.enum(LEAVE_LOCATION_TYPES, { error: required }),
      startDate: requiredDate,
      endDate: requiredDate,
    })
    .superRefine((values, ctx) => {
      // A same-day leave is valid; only an end before the start is rejected.
      if (
        isValidDateOnly(values.startDate) &&
        isValidDateOnly(values.endDate) &&
        values.endDate < values.startDate
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: t('leaves.endDateBeforeStart'),
        })
      }
    })
}

export type LeaveFormSchema = ReturnType<typeof createLeaveFormSchema>
export type LeaveFormInput = z.input<LeaveFormSchema>
export type LeaveFormValues = z.output<LeaveFormSchema>

export const EMPTY_LEAVE_FORM: Partial<LeaveFormInput> = {
  startDate: '',
  endDate: '',
}

export function toLeaveRequest(values: LeaveFormValues): EmployeeLeaveRequest {
  return {
    employeeId: values.employee.employeeId,
    leaveType: values.leaveType,
    locationType: values.locationType,
    startDate: values.startDate,
    endDate: values.endDate,
  }
}
