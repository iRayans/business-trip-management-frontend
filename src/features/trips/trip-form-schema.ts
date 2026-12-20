import type { TFunction } from 'i18next'
import { z } from 'zod'
import { getTodayInRiyadh, isValidDateOnly } from '@/lib/dates'
import {
  TRIP_TYPES,
  type TripRequest,
  type TripType,
} from '@/features/trips/trip-types'

// Constraints confirmed by the backend contract.
export const TRIP_NAME_MAX = 50
export const TRIP_DECISION_NUMBER_MAX = 50
export const TRIP_DESTINATION_MAX = 255

/** Messages are resolved through `t` so every validation text comes from ar.json. */
export function createTripFormSchema(t: TFunction) {
  // Empty means "not set"; anything else must be a real calendar date.
  const optionalDate = z
    .string()
    .refine((value) => value === '' || isValidDateOnly(value), {
      error: t('validation.invalidDate'),
    })

  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, t('validation.tripNameRequired'))
        .max(TRIP_NAME_MAX, t('validation.maxLength', { max: TRIP_NAME_MAX })),
      // Kept as a string (never a number) so leading zeros are preserved.
      // ASCII digits only; there is no approved "digits only" message, so the
      // existing generic invalid-input text is used for that case.
      decisionNumber: z
        .string()
        .trim()
        .min(1, t('validation.required'))
        .max(
          TRIP_DECISION_NUMBER_MAX,
          t('validation.maxLength', { max: TRIP_DECISION_NUMBER_MAX }),
        )
        .regex(/^[0-9]+$/, t('errors.badRequest')),
      destination: z
        .string()
        .trim()
        .min(1, t('validation.destinationRequired'))
        .max(
          TRIP_DESTINATION_MAX,
          t('validation.maxLength', { max: TRIP_DESTINATION_MAX }),
        ),
      type: z.enum(TRIP_TYPES, { error: t('validation.tripTypeRequired') }),
      purpose: z.string().trim(),
      startDate: optionalDate,
      endDate: optionalDate,
    })
    .superRefine((values, ctx) => {
      const { startDate, endDate } = values
      if (
        isValidDateOnly(startDate) &&
        isValidDateOnly(endDate) &&
        endDate < startDate
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: t('validation.plannedDateOrder'),
        })
      }
    })
}

export type TripFormSchema = ReturnType<typeof createTripFormSchema>
export type TripFormInput = z.input<TripFormSchema>
export type TripFormValues = z.output<TripFormSchema>

export const EMPTY_TRIP_FORM: Partial<TripFormInput> = {
  name: '',
  decisionNumber: '',
  destination: '',
  purpose: '',
  startDate: '',
  endDate: '',
}

/** Converts validated form values to the API body (empty optionals become null). */
export function toTripRequest(values: TripFormValues): TripRequest {
  return {
    name: values.name,
    decisionNumber: values.decisionNumber,
    destination: values.destination,
    type: values.type satisfies TripType,
    purpose: values.purpose === '' ? null : values.purpose,
    startDate: values.startDate === '' ? null : values.startDate,
    endDate: values.endDate === '' ? null : values.endDate,
  }
}

export type ActualDateKind = 'start' | 'complete'

/**
 * Actual lifecycle date: required, a real date, not in the future (Saudi
 * business date) and, when completing, not before the actual start date.
 */
export function createActualDateSchema(
  t: TFunction,
  kind: ActualDateKind,
  notBefore: string | null,
) {
  return z.object({
    actualDate: z
      .string()
      .min(
        1,
        t(
          kind === 'start'
            ? 'validation.actualStartRequired'
            : 'validation.actualEndRequired',
        ),
      )
      .refine(isValidDateOnly, { error: t('validation.invalidDate') })
      .refine((value) => value <= getTodayInRiyadh(), {
        error: t('validation.futureActualDate'),
      })
      .refine((value) => notBefore === null || value >= notBefore, {
        error: t('validation.actualDateOrder'),
      }),
  })
}

export type ActualDateValues = z.output<
  ReturnType<typeof createActualDateSchema>
>
