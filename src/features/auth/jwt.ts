export interface TokenInfo {
  username: string
  /** Expiration as epoch milliseconds. */
  expiresAt: number
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/**
 * Reads `sub` and `exp` from a JWT for UI purposes only (display name and
 * session timeout). This is NOT signature verification: the backend remains
 * the only authority on whether a token is valid. Returns null if malformed.
 */
export function readTokenInfo(token: string): TokenInfo | null {
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[1]) return null
  try {
    const payload: unknown = JSON.parse(decodeBase64Url(parts[1]))
    if (typeof payload !== 'object' || payload === null) return null
    const { sub, exp } = payload as Record<string, unknown>
    if (typeof sub !== 'string' || sub === '') return null
    if (typeof exp !== 'number' || !Number.isFinite(exp)) return null
    return { username: sub, expiresAt: exp * 1000 }
  } catch {
    return null
  }
}
