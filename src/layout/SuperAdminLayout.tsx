import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import type { AdminUser } from '../features/auth/authApi'
import './SuperAdminLayout.css'

interface SuperAdminLayoutProps {
  user: AdminUser
  onSignOut: () => void
}

export function SuperAdminLayout({ user, onSignOut }: SuperAdminLayoutProps) {
  return (
    <div className="super-admin-layout">
      <Sidebar user={user} onSignOut={onSignOut} />
      <Outlet />
    </div>
  )
}
