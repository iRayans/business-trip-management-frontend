import {
  ApiError,
  getErrorMessageKey,
  type ErrorMessageKey,
} from '@/lib/api-error'

export type TripErrorKey =
  | ErrorMessageKey
  | 'trips.notFound'
  | 'trips.exportOnlyCompleted'
  | 'trips.exportFailed'
  | 'trips.onlyScheduledEditable'
  | 'trips.invalidTransition'
  | 'trips.employeeInOngoingTrip'
  | 'validation.decisionNumberDuplicate'

type TripOperation = 'read' | 'create' | 'update' | 'lifecycle' | 'export'

// The 409 body currently has no error-code member (only `detail`, `status` and
// `title`), so this phrase in `detail` is the only way to tell "an assigned
// employee is in another ongoing trip" from other conflicts. It is used only to
// pick an approved translation and is never displayed. Replace it with the
// stable `EMPLOYEE_IN_ONGOING_TRIP` code once the backend includes it.
const ONGOING_TRIP_CONFLICT_PHRASE = 'participating in another ongoing trip'

function isEmployeeInOngoingTripConflict(error: ApiError): boolean {
  const detail = error.problem?.detail
  return (
    typeof detail === 'string' &&
    detail.toLowerCase().includes(ONGOING_TRIP_CONFLICT_PHRASE)
  )
}

// A duplicate decision number is a 409 like "trip not scheduled", and the
// verified contract gives no error-code member to tell them apart. The detail
// text is used only to pick an approved translation and is never displayed.
// Replace it with a stable code once the backend provides one.
function isDuplicateDecisionNumberConflict(error: ApiError): boolean {
  const detail = error.problem?.detail
  return typeof detail === 'string' && /decision/i.test(detail)
}

/** Error text for trip operations; always an approved translation key. */
export function getTripErrorKey(
  error: unknown,
  operation: TripOperation,
): TripErrorKey {
  if (error instanceof ApiError) {
    if (error.kind === 'notFound') return 'trips.notFound'
    if (operation === 'export') {
      // Only completed trips can be exported; 401/403 use the shared messages.
      if (error.kind === 'conflict') return 'trips.exportOnlyCompleted'
      if (error.kind === 'server') return 'trips.exportFailed'
    }
    // 409 means the trip is not in a status that allows the operation.
    if (error.kind === 'conflict') {
      // Creating a trip has no status-related conflict, so a 409 there can only
      // be the duplicate decision number. An update can also conflict because
      // the trip is no longer scheduled, so it needs the detail to match.
      if (
        operation === 'create' ||
        (operation === 'update' && isDuplicateDecisionNumberConflict(error))
      ) {
        return 'validation.decisionNumberDuplicate'
      }
      if (operation === 'update') return 'trips.onlyScheduledEditable'
      if (operation === 'lifecycle') {
        // Every other lifecycle conflict keeps the generic transition message.
        if (isEmployeeInOngoingTripConflict(error)) {
          return 'trips.employeeInOngoingTrip'
        }
        return 'trips.invalidTransition'
      }
    }
  }
  return getErrorMessageKey(error)
}
