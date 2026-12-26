import { readTokenInfo, type TokenInfo } from '@/features/auth/jwt'

const STORAGE_KEY = 'accessToken'

// Storage can be unavailable or blocked (e.g. private mode); auth then simply
// works for the current page load only.
export function saveToken(token: string) {
  try {
    localStorage.setItem(STORAGE_KEY, token)
  } catch {
    // Not persisted.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}

/**
 * The stored token and its claims, or null. A missing, malformed or expired
 * token is removed instead of restored. The backend still decides validity.
 */
export function loadStoredSession(): { token: string; info: TokenInfo } | null {
  let token: string | null
  try {
    token = localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
  if (token === null) return null
  const info = readTokenInfo(token)
  if (!info || info.expiresAt <= Date.now()) {
    clearToken()
    return null
  }
  return { token, info }
}
