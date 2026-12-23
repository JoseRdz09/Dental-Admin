import { useState } from 'react'
import type { FormEvent } from 'react'
import { DentalAdminBrand } from '../../components/DentalAdminBrand'
import { getAuthError, signIn } from './authApi'
import type { AdminUser } from './authApi'
import dentalSuite from './assets/dental-suite.jpg'
import './login.css'

interface LoginPageProps {
  checkingSession: boolean
  message: string
  onSignIn: (user: AdminUser) => void
}

export function LoginPage({ checkingSession, message, onSignIn }: LoginPageProps) {
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(message)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setSubmitting(true)

    try {
      onSignIn(await signIn({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      }))
    } catch (requestError) {
      setError(getAuthError(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth">
      <section className="auth-card" aria-labelledby="auth-title">
        <img className="auth-card__photo" src={dentalSuite} alt="" fetchPriority="high" />
        <div className="auth-card__panel">
          <div className="auth-card__content">
            <div className="auth-brand"><DentalAdminBrand /></div>
            <header className="auth-heading">
              <h1 id="auth-title">Iniciar sesión</h1>
              <p>Accede al panel de administración de organizaciones.</p>
            </header>

            <form className="auth-form" onSubmit={handleSubmit} aria-busy={submitting}>
              <label className="auth-field" htmlFor="admin-email">
                Correo electrónico
                <input id="admin-email" name="email" type="email" autoComplete="username" placeholder="nombre@correo.com" maxLength={255} required />
              </label>
              <div className="auth-field">
                <label htmlFor="admin-password">Contraseña</label>
                <div className="auth-password">
                  <input id="admin-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required />
                  <button className="auth-password__toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-controls="admin-password">
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={checkingSession || submitting}>
                {submitting ? 'Ingresando…' : checkingSession ? 'Verificando sesión…' : 'Ingresar'}
                <span aria-hidden="true">→</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}
