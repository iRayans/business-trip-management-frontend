import {
  ApiError,
  getErrorMessageKey,
  type ErrorMessageKey,
} from '@/lib/api-error'
import {
  OVERTIME_MONTHS,
  type OvertimeMonth,
} from '@/features/overtime/overtime-periods'

export type OvertimeErrorKey =
  | ErrorMessageKey
  | 'overtime.errors.invalidInput'
  | 'overtime.errors.notFound'
  | 'overtime.errors.civilianOnly'
  | 'overtime.errors.failed'

// Stable error code of a 409 caused by an employee already having a record in
// one of the requested months.
const DUPLICATE_CODE = 'OVERTIME_DUPLICATE'

/**
 * The months reported by an `OVERTIME_DUPLICATE` conflict, in calendar order.
 * Null when the error is not that conflict.
 */
export function getDuplicateMonths(error: unknown): OvertimeMonth[] | null {
  if (
    !(error instanceof ApiError) ||
    error.kind !== 'conflict' ||
    error.problem?.code !== DUPLICATE_CODE
  ) {
    return null
  }
  const reported: unknown = error.problem.months
  const months = Array.isArray(reported) ? (reported as unknown[]) : []
  return OVERTIME_MONTHS.filter((month) => months.includes(month))
}

/**
 * Error text for overtime operations; always an approved translation key.
 * 401/403 keep the shared messages.
 */
export function getOvertimeErrorKey(error: unknown): OvertimeErrorKey {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case 'badRequest':
        return 'overtime.errors.invalidInput'
      case 'notFound':
        return 'overtime.errors.notFound'
      case 'conflict':
        // A duplicate without usable months has no month-specific text, so it
        // gets the generic conflict message instead of the civilians-only one.
        return getDuplicateMonths(error) !== null ||
          error.problem?.code === DUPLICATE_CODE
          ? 'errors.conflict'
          : 'overtime.errors.civilianOnly'
      case 'server':
        return 'overtime.errors.failed'
    }
  }
  return getErrorMessageKey(error)
}
