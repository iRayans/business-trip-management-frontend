import { Navigate, Outlet } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'

/** UI guard only; the backend enforces authorization. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}

export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />
}
