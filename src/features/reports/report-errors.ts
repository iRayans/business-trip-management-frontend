import {
  ApiError,
  getErrorMessageKey,
  type ErrorMessageKey,
} from '@/lib/api-error'

export type ReportErrorKey =
  | ErrorMessageKey
  | 'reports.employeeTripsReport.invalidInput'
  | 'reports.employeeTripsReport.employeeNotFound'
  | 'reports.employeeTripsReport.exportFailed'

/** Error text for the employee trips report; always an approved translation key. */
export function getEmployeeTripsReportErrorKey(error: unknown): ReportErrorKey {
  if (error instanceof ApiError) {
    if (error.kind === 'badRequest') {
      return 'reports.employeeTripsReport.invalidInput'
    }
    if (error.kind === 'notFound') {
      return 'reports.employeeTripsReport.employeeNotFound'
    }
    if (error.kind === 'server') {
      return 'reports.employeeTripsReport.exportFailed'
    }
  }
  // 401/403 and network errors use the shared messages.
  return getErrorMessageKey(error)
}
