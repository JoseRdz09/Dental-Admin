import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { signOut, type AdminUser } from '../features/auth/authApi'
import { DentalAdminBrand } from './DentalAdminBrand'
import './Sidebar.css'

interface SidebarProps {
  user: AdminUser
  onSignOut: () => void
}

export function Sidebar({ user, onSignOut }: SidebarProps) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    setSigningOut(true)

    try {
      await signOut()
      onSignOut()
    } catch {
      setError('No se pudo cerrar la sesión. Inténtalo de nuevo.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand"><DentalAdminBrand /></div>
      <nav aria-label="Panel">
        <NavLink className="admin-sidebar__link" to="/organizaciones">
          <span className="admin-sidebar__building" aria-hidden="true" /> Organizaciones
        </NavLink>
        <NavLink className="admin-sidebar__link" to="/suscripciones">
          <span className="admin-sidebar__calendar" aria-hidden="true" /> Suscripciones
        </NavLink>
        <NavLink className="admin-sidebar__link" to="/planes">
          <span className="admin-sidebar__plan" aria-hidden="true" /> Planes
        </NavLink>
      </nav>
      <div className="admin-sidebar__account">
        <span className="admin-sidebar__avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
        <div><strong>{user.name}</strong><small>Superadministración</small></div>
        <button type="button" className="admin-sidebar__logout" onClick={handleSignOut} disabled={signingOut}>
          {signingOut ? 'Cerrando…' : 'Cerrar sesión'}
        </button>
        {error && <p className="admin-sidebar__error" role="alert">{error}</p>}
      </div>
    </aside>
  )
}
