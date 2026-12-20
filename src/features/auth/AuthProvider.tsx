import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { setAccessToken, setUnauthorizedHandler } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'
import {
  AuthContext,
  type AuthContextValue,
} from '@/features/auth/auth-context'
import { readTokenInfo, type TokenInfo } from '@/features/auth/jwt'

// setTimeout cannot exceed a signed 32-bit integer.
const MAX_TIMER_MS = 2 ** 31 - 1

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // Only display data is React state. The token itself lives in api-client memory.
  const [session, setSession] = useState<TokenInfo | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)

  const endSession = useCallback(
    (expired: boolean) => {
      setAccessToken(null)
      setSession(null)
      setSessionExpired(expired)
      void queryClient.cancelQueries()
      queryClient.clear()
    },
    [queryClient],
  )

  const startSession = useCallback((accessToken: string) => {
    const info = readTokenInfo(accessToken)
    if (!info || info.expiresAt <= Date.now()) throw new ApiError('unknown')
    setAccessToken(accessToken)
    setSession(info)
    setSessionExpired(false)
  }, [])

  const logout = useCallback(() => endSession(false), [endSession])

  // A protected request rejected with 401 ends the session.
  useEffect(() => {
    setUnauthorizedHandler(() => endSession(true))
    return () => setUnauthorizedHandler(null)
  }, [endSession])

  // End the session when the token expires, including after the tab was asleep.
  const expiresAt = session?.expiresAt
  useEffect(() => {
    if (expiresAt === undefined) return
    const endIfExpired = () => {
      if (Date.now() >= expiresAt) endSession(true)
    }
    const timer = window.setTimeout(
      endIfExpired,
      Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMER_MS),
    )
    document.addEventListener('visibilitychange', endIfExpired)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', endIfExpired)
    }
  }, [expiresAt, endSession])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: session !== null,
      username: session?.username ?? null,
      sessionExpired,
      startSession,
      logout,
    }),
    [session, sessionExpired, startSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
