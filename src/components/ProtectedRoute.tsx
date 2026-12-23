import { Navigate, Outlet } from 'react-router-dom'
import type { AdminUser } from '../features/auth/authApi'

interface ProtectedRouteProps {
  user: AdminUser | null
  checkingSession: boolean
}

export function ProtectedRoute({ user, checkingSession }: ProtectedRouteProps) {
  if (checkingSession) {
    return <main className="auth-session-loading" role="status">Verificando sesión…</main>
  }

  if (user?.role !== 'super_admin') {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
