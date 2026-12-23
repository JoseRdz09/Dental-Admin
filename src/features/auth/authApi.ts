import { AdminApiError, AdminResponseError, adminRequest, prepareCsrf } from '../../lib/adminApi'

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'super_admin'
}

interface Credentials {
  email: string
  password: string
}

function readAdminUser(payload: { user?: Partial<AdminUser> } | null): AdminUser {
  const user = payload?.user
  if (typeof user?.id !== 'number' || typeof user.name !== 'string'
    || typeof user.email !== 'string' || user.role !== 'super_admin') {
    throw new AdminResponseError()
  }

  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

export async function signIn(credentials: Credentials): Promise<AdminUser> {
  await prepareCsrf()
  try {
    const payload = await adminRequest<{ user: AdminUser }>('login', { method: 'POST', body: credentials })
    return readAdminUser(payload)
  } catch (error) {
    if (error instanceof AdminResponseError || error instanceof TypeError) {
      // La sesión puede haberse guardado aunque el navegador no haya podido leer la respuesta.
      const current = await restoreSession().catch(() => null)
      if (current?.email.toLowerCase() === credentials.email.toLowerCase()) return current
    }
    throw error
  }
}

export async function restoreSession(signal?: AbortSignal): Promise<AdminUser> {
  await prepareCsrf(signal)
  const payload = await adminRequest<{ user: AdminUser }>('session/window', { method: 'POST', signal })
  return readAdminUser(payload)
}

export async function signOut() {
  try {
    await prepareCsrf()
    await adminRequest('logout', { method: 'POST' })
  } catch (error) {
    if (!(error instanceof AdminApiError) || error.status !== 401) throw error
  }
}

export function getAuthError(error: unknown): string {
  if (error instanceof AdminResponseError) {
    return 'No se pudo confirmar la sesión. Inténtalo de nuevo.'
  }

  if (error instanceof AdminApiError) {
    switch (error.status) {
      case 401:
      case 422:
        return 'El correo o la contraseña son incorrectos.'
      case 403:
        return 'Esta cuenta no tiene acceso al panel de administración.'
      case 419:
        return 'La sesión de seguridad expiró. Inténtalo de nuevo.'
      case 429:
        return 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.'
      default:
        return 'El servidor no pudo completar el inicio de sesión. Inténtalo de nuevo.'
    }
  }

  return 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
}
