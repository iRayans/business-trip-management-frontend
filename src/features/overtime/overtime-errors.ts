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
  | 'overtime.errors.annualQuotaExceeded'
  | 'overtime.errors.invalidYear'
  | 'overtime.errors.quotaAlreadyConfigured'
  | 'overtime.errors.quotaBelowUsage'
  | 'overtime.errors.quotaNotConfigured'
  | 'overtime.errors.quotaFull'
  | 'overtime.errors.duplicate'

/** The stable `code` of a ProblemDetail response, if it has one. */
function getProblemCode(error: ApiError): string | undefined {
  const code = error.problem?.code
  return typeof code === 'string' ? code : undefined
}

/**
 * The months a conflict refers to (a duplicate, a full month, a month below its
 * usage), in calendar order; empty when the error names none.
 */
export function getConflictMonths(error: unknown): OvertimeMonth[] {
  if (!(error instanceof ApiError)) return []
  const reported: unknown = error.problem?.months
  if (!Array.isArray(reported)) return []
  const months: unknown[] = reported
  return OVERTIME_MONTHS.filter((month) => months.includes(month))
}

/**
 * Error text for overtime operations; always an approved translation key.
 * Stable backend codes win over the HTTP status; 401/403 keep the shared messages.
 */
export function getOvertimeErrorKey(error: unknown): OvertimeErrorKey {
  if (error instanceof ApiError) {
    switch (getProblemCode(error)) {
      case 'ANNUAL_QUOTA_EXCEEDED':
        return 'overtime.errors.annualQuotaExceeded'
      case 'INVALID_YEAR':
        return 'overtime.errors.invalidYear'
      case 'QUOTA_ALREADY_CONFIGURED':
        return 'overtime.errors.quotaAlreadyConfigured'
      case 'QUOTA_BELOW_USAGE':
        return 'overtime.errors.quotaBelowUsage'
      case 'QUOTA_NOT_CONFIGURED':
        return 'overtime.errors.quotaNotConfigured'
      case 'OVERTIME_QUOTA_FULL':
        return 'overtime.errors.quotaFull'
      case 'OVERTIME_DUPLICATE':
        return 'overtime.errors.duplicate'
    }
    switch (error.kind) {
      case 'badRequest':
        return 'overtime.errors.invalidInput'
      case 'notFound':
        return 'overtime.errors.notFound'
      // Without a known code, the approved meaning of a 409 is the civilians-only rule.
      case 'conflict':
        return 'overtime.errors.civilianOnly'
      case 'server':
        return 'overtime.errors.failed'
    }
  }
  return getErrorMessageKey(error)
}
