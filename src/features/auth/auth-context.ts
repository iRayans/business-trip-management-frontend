import { createContext, useContext } from 'react'

export interface AuthContextValue {
  isAuthenticated: boolean
  /** Username from the JWT `sub` claim, for display only. */
  username: string | null
  /** True when the last session ended by token expiry or a rejected (401) request. */
  sessionExpired: boolean
  /** Stores the access token (memory and localStorage). Throws ApiError if the token is unusable. */
  startSession: (accessToken: string) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider.')
  return context
}
