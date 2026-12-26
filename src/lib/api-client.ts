import { ApiError, kindFromStatus, type ProblemDetail } from '@/lib/api-error'

// The access token is kept in this module's memory for requests (never in React
// state or cookies, and never logged). AuthProvider persists it in localStorage.
let accessToken: string | null = null
let unauthorizedHandler: (() => void) | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

/** Called when a request that carried the current token is rejected with 401. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

function getBaseUrl(): string {
  let url: URL
  try {
    url = new URL(import.meta.env.VITE_API_BASE_URL?.trim() ?? '')
  } catch {
    throw new ApiError('config')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ApiError('config')
  }
  return url.href.replace(/\/+$/, '')
}

function isRecord(value: unknown): value is ProblemDetail {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  /** Attach the Bearer token and end the session on 401. Defaults to true; the login call sets false. */
  auth?: boolean
}

/** Builds the error for a non-2xx response; a 401 for the current token ends the session. */
function failFromResponse(
  response: Response,
  text: string,
  auth: boolean,
  tokenUsed: string | null,
): ApiError {
  const parsed = tryParseJson(text)
  const apiError = new ApiError(kindFromStatus(response.status), {
    status: response.status,
    problem: isRecord(parsed) ? parsed : undefined,
  })
  // Ignore a stale 401 (e.g. for a token that was already replaced or cleared).
  if (auth && response.status === 401 && tokenUsed === accessToken) {
    unauthorizedHandler?.()
  }
  return apiError
}

/**
 * Minimal typed-by-caller fetch wrapper. Resolves with the parsed JSON body, or
 * `undefined` for empty (e.g. 204) responses. Callers must validate the shape.
 * Rejects with ApiError. Never retries and never logs.
 */
export async function apiRequest(
  path: string,
  { method = 'GET', body, signal, auth = true }: ApiRequestOptions = {},
): Promise<unknown> {
  const url = `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const tokenUsed = accessToken

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    if (!tokenUsed) throw new ApiError('unauthorized')
    headers.Authorization = `Bearer ${tokenUsed}`
  }

  let response: Response
  let text: string
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      signal,
    })
    text = await response.text()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('network')
  }

  if (!response.ok) throw failFromResponse(response, text, auth, tokenUsed)

  if (response.status === 204 || text.trim() === '') return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    // e.g. an HTML page served by a misconfigured base URL.
    throw new ApiError('unknown', { status: response.status })
  }
}

export interface DownloadedFile {
  blob: Blob
  /**
   * Raw `Content-Disposition` header. Null when absent, and also when a
   * cross-origin response does not list it in `Access-Control-Expose-Headers`.
   */
  contentDisposition: string | null
}

/**
 * Authenticated binary download. Same token handling and error mapping as
 * `apiRequest`, but the success body is returned as a Blob together with the
 * `Content-Disposition` header. An empty body is an error, never an empty file.
 * Error bodies are still read as text, so a JSON ProblemDetail is parsed even
 * though the success body is binary.
 */
export async function apiDownloadFile(
  path: string,
  {
    signal,
    body,
  }: {
    signal?: AbortSignal
    /** When present the request is a POST with this JSON body; otherwise a GET. */
    body?: unknown
  } = {},
): Promise<DownloadedFile> {
  const url = `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const tokenUsed = accessToken
  if (!tokenUsed) throw new ApiError('unauthorized')

  // Errors are still ProblemDetail JSON; the success body is binary.
  const headers: Record<string, string> = {
    Authorization: `Bearer ${tokenUsed}`,
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('network')
  }

  if (!response.ok) {
    let text = ''
    try {
      text = await response.text()
    } catch {
      // The status alone is enough to classify the failure.
    }
    throw failFromResponse(response, text, true, tokenUsed)
  }

  let blob: Blob
  try {
    blob = await response.blob()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('network')
  }
  if (blob.size === 0)
    throw new ApiError('unknown', { status: response.status })
  return {
    blob,
    contentDisposition: response.headers.get('Content-Disposition'),
  }
}

/** Authenticated binary download (e.g. an XLSX export) when only the Blob is needed. */
export async function apiDownload(
  path: string,
  options: { signal?: AbortSignal } = {},
): Promise<Blob> {
  return (await apiDownloadFile(path, options)).blob
}
