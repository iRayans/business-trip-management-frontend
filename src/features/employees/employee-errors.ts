import {
  ApiError,
  getErrorMessageKey,
  type ErrorMessageKey,
} from '@/lib/api-error'

export type EmployeeErrorKey = ErrorMessageKey | 'employees.notFound'

/** Error text for employee operations; always an approved translation key. */
export function getEmployeeErrorKey(error: unknown): EmployeeErrorKey {
  if (error instanceof ApiError && error.kind === 'notFound') {
    return 'employees.notFound'
  }
  return getErrorMessageKey(error)
}
