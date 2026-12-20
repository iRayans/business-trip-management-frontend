export type ApiErrorKind =
  | 'config'
  | 'network'
  | 'badRequest'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'server'
  | 'unknown'

/** RFC 9457 / Spring ProblemDetail. Only the standard members are named; extensions stay `unknown`. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  [extension: string]: unknown
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | undefined
  /** Parsed error body when the server returned a JSON object. Never shown to users directly. */
  readonly problem: ProblemDetail | undefined

  constructor(
    kind: ApiErrorKind,
    details: { status?: number; problem?: ProblemDetail } = {},
  ) {
    super(
      `API request failed (${kind}${details.status ? ` ${details.status}` : ''})`,
    )
    this.name = 'ApiError'
    this.kind = kind
    this.status = details.status
    this.problem = details.problem
  }
}

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 400) return 'badRequest'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'notFound'
  if (status === 409) return 'conflict'
  if (status >= 500) return 'server'
  return 'unknown'
}

export type ErrorMessageKey =
  | 'errors.generic'
  | 'errors.network'
  | 'errors.badRequest'
  | 'errors.notFound'
  | 'errors.conflict'
  | 'errors.server'
  | 'auth.unauthorized'
  | 'auth.forbidden'

/** Maps any error to an approved translation key. Raw backend text is never displayed. */
export function getErrorMessageKey(error: unknown): ErrorMessageKey {
  if (!(error instanceof ApiError)) return 'errors.generic'
  switch (error.kind) {
    case 'network':
      return 'errors.network'
    case 'badRequest':
      return 'errors.badRequest'
    case 'unauthorized':
      return 'auth.unauthorized'
    case 'forbidden':
      return 'auth.forbidden'
    case 'notFound':
      return 'errors.notFound'
    case 'conflict':
      return 'errors.conflict'
    case 'server':
      return 'errors.server'
    default:
      return 'errors.generic'
  }
}

/**
 * Field names from a Spring validation ProblemDetail (`errors` object mapping
 * field name -> backend message). Only the names are used by the UI; the
 * backend message text is never displayed.
 */
export function getFieldErrorNames(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.kind !== 'badRequest') return []
  const errors = error.problem?.errors
  if (typeof errors !== 'object' || errors === null || Array.isArray(errors)) {
    return []
  }
  return Object.keys(errors)
}
