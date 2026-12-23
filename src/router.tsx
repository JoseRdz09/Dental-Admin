import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { restoreSession, type AdminUser } from './features/auth/authApi'
import { LoginPage } from './features/auth/LoginPage'
import { OrganizationOwnersPage } from './features/superAdmin/organizations/pages/OrganizationOwnersPage'
import { OrganizationsPage } from './features/superAdmin/organizations/pages/OrganizationsPage'
import { OrganizationsQueryProvider } from './features/superAdmin/organizations/queries/OrganizationsQueryProvider'
import { PlansPage } from './features/superAdmin/plans/pages/PlansPage'
import { SubscriptionsPage } from './features/superAdmin/subscriptions/pages/SubscriptionsPage'
import { SuperAdminLayout } from './layout/SuperAdminLayout'

export function AppRouter() {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [sessionMessage, setSessionMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    restoreSession(controller.signal)
      .then((currentUser) => {
        if (!controller.signal.aborted) setUser(currentUser)
      })
      .catch(() => {
        // El formulario queda disponible si la sesión no se puede recuperar.
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false)
      })

    return () => controller.abort()
  }, [])

  const handleSessionExpired = useCallback(() => {
    setSessionMessage('Vuelve a iniciar sesión para continuar.')
    setUser(null)
  }, [])

  function handleSignIn(currentUser: AdminUser) {
    setSessionMessage('')
    setUser(currentUser)
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/organizaciones" replace /> : (
          <LoginPage checkingSession={checkingSession} message={sessionMessage} onSignIn={handleSignIn} />
        )}
      />
      <Route element={<ProtectedRoute user={user} checkingSession={checkingSession} />}>
        <Route element={user && <SuperAdminLayout user={user} onSignOut={() => setUser(null)} />}>
          <Route path="/organizaciones" element={<OrganizationsQueryProvider onSessionExpired={handleSessionExpired} />}>
            <Route index element={<OrganizationsPage onSessionExpired={handleSessionExpired} />} />
            <Route path=":organizationId/usuarios" element={<OrganizationOwnersPage onSessionExpired={handleSessionExpired} />} />
          </Route>
          <Route path="/suscripciones" element={<OrganizationsQueryProvider key="subscriptions" onSessionExpired={handleSessionExpired} />}>
            <Route index element={<SubscriptionsPage onSessionExpired={handleSessionExpired} />} />
          </Route>
          <Route path="/planes" element={<OrganizationsQueryProvider key="plans" onSessionExpired={handleSessionExpired} />}>
            <Route index element={<PlansPage onSessionExpired={handleSessionExpired} />} />
          </Route>
          <Route path="/suscripciones/planes" element={<Navigate to="/planes" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/organizaciones" replace />} />
    </Routes>
  )
}
