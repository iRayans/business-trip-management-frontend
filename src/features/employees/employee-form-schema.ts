import type { TFunction } from 'i18next'
import { z } from 'zod'
import { EMPLOYEE_TYPES } from '@/features/employees/employee-types'

// Constraints confirmed by the backend contract.
export const EMPLOYEE_NUMBER_MAX = 50
export const NAME_MAX = 100
// ASCII digits only, exactly ten, starting with 05.
const PHONE_PATTERN = /^05[0-9]{8}$/

/** Messages are resolved through `t` so every validation text comes from ar.json. */
export function createEmployeeFormSchema(t: TFunction) {
  return z.object({
    employeeNumber: z
      .string()
      .trim()
      .min(1, t('validation.employeeNumberRequired'))
      .max(
        EMPLOYEE_NUMBER_MAX,
        t('validation.maxLength', { max: EMPLOYEE_NUMBER_MAX }),
      ),
    firstName: z
      .string()
      .trim()
      .min(1, t('validation.firstNameRequired'))
      .max(NAME_MAX, t('validation.maxLength', { max: NAME_MAX })),
    lastName: z
      .string()
      .trim()
      .min(1, t('validation.lastNameRequired'))
      .max(NAME_MAX, t('validation.maxLength', { max: NAME_MAX })),
    phoneNumber: z
      .string()
      .trim()
      .min(1, t('validation.phoneRequired'))
      .regex(PHONE_PATTERN, t('validation.invalidPhone')),
    // No default: an unselected value (undefined or '') fails with the required message.
    employeeType: z.enum(EMPLOYEE_TYPES, {
      error: t('validation.employeeTypeRequired'),
    }),
  })
}

type EmployeeFormSchema = ReturnType<typeof createEmployeeFormSchema>
export type EmployeeFormInput = z.input<EmployeeFormSchema>
export type EmployeeFormValues = z.output<EmployeeFormSchema>

/** Defaults may omit the type so that nothing is preselected on creation. */
export type EmployeeFormDefaults = Omit<EmployeeFormInput, 'employeeType'> &
  Partial<Pick<EmployeeFormInput, 'employeeType'>>
