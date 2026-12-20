import {
  ApiError,
  getErrorMessageKey,
  type ErrorMessageKey,
} from '@/lib/api-error'

export type AssignmentErrorKey =
  | ErrorMessageKey
  | 'trips.notFound'
  | 'assignments.assignFailed'
  | 'assignments.notFound'
  | 'assignments.onlyScheduled'

type AssignmentOperation = 'read' | 'assign' | 'remove'

/**
 * Error text for assignment operations; always an approved translation key.
 *
 * For assignment creation a 400, 404 or 409 can mean a duplicate, an unknown
 * employee or trip, an inactive employee, a non-scheduled trip or an overlap,
 * and the status code alone cannot tell them apart. They therefore share the
 * generic "assignment failed" message instead of guessing a cause.
 */
export function getAssignmentErrorKey(
  error: unknown,
  operation: AssignmentOperation,
): AssignmentErrorKey {
  if (error instanceof ApiError) {
    if (operation === 'read' && error.kind === 'notFound') {
      return 'trips.notFound'
    }
    if (
      operation === 'assign' &&
      (error.kind === 'badRequest' ||
        error.kind === 'notFound' ||
        error.kind === 'conflict')
    ) {
      return 'assignments.assignFailed'
    }
    if (operation === 'remove') {
      if (error.kind === 'notFound') return 'assignments.notFound'
      // Removal is only rejected with 409 for a trip that is no longer scheduled.
      if (error.kind === 'conflict') return 'assignments.onlyScheduled'
    }
  }
  return getErrorMessageKey(error)
}
