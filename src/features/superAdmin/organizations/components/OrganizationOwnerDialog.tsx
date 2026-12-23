import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AdminApiError } from '../../../../lib/adminApi'
import { isSessionError, organizationKeys } from '../queries/organizationQueries'
import { createOwner, findOwnerAccount, linkOwner } from '../services/organizationOwnersApi'
import type { OwnerAccount, OwnerLookup } from '../types/organizationOwner'

interface Props {
  organizationId: string
  onClose: () => void
  onSaved: (message: string) => void
  onSessionExpired: () => void
}

type OwnerAction =
  | { kind: 'create'; fields: FormData; email: string }
  | { kind: 'link'; userId: number }
  | { kind: 'lookup'; email: string }

export function OrganizationOwnerDialog({ organizationId, onClose, onSaved, onSessionExpired }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'create' | 'link'>('create')
  const [email, setEmail] = useState('')
  const [account, setAccount] = useState<OwnerLookup>()
  const mutation = useMutation({
    gcTime: 0,
    mutationFn: (action: OwnerAction): Promise<OwnerLookup | { data: OwnerAccount }> => {
      switch (action.kind) {
        case 'lookup':
          return findOwnerAccount(organizationId, action.email)
        case 'link':
          return linkOwner(organizationId, action.userId)
        case 'create': {
          const { fields } = action
          const input = {
            name: String(fields.get('name')).trim(),
            email: action.email,
            password: String(fields.get('password')),
            password_confirmation: String(fields.get('password_confirmation')),
          }
          // Retira las contraseñas de las variables que conserva la mutación.
          fields.delete('password')
          fields.delete('password_confirmation')
          return createOwner(organizationId, input)
        }
      }
    },
    onSuccess: (_, action) => {
      if (action.kind !== 'lookup') {
        return queryClient.invalidateQueries({ queryKey: organizationKeys.owners(organizationId), exact: true })
      }
    },
  })
  const busy = mutation.isPending
  const errors = mutation.error instanceof AdminApiError ? mutation.error.fields : {}

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function resetFeedback() {
    setAccount(undefined)
    mutation.reset()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || account?.is_owner) return

    const action: OwnerAction = mode === 'create'
      ? { kind: 'create', fields: new FormData(event.currentTarget), email: email.trim() }
      : account ? { kind: 'link', userId: account.data.id } : { kind: 'lookup', email: email.trim() }

    mutation.mutate(action, {
      onSuccess: (result) => {
        if ('is_owner' in result) {
          setAccount(result)
        } else if (action.kind === 'create') {
          onSaved(`Se creó la cuenta de ${result.data.name} y se le asignó el rol de propietario.`)
        } else {
          onSaved(`Se asignó a ${result.data.name} como propietario.`)
        }
      },
      onError: (error) => {
        if (isSessionError(error)) onSessionExpired()
      },
    })
  }

  const submitLabel = mode === 'create' ? 'Crear propietario'
    : account ? 'Vincular como propietario' : 'Buscar cuenta'

  return (
    <dialog ref={dialog} className="org-dialog org-dialog--small" aria-labelledby="org-owner-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <form onSubmit={submit}>
        <header className="org-dialog__header">
          <h2 id="org-owner-title">Asignar propietario</h2>
          <button className="org-close" type="button" disabled={busy} onClick={onClose} aria-label="Cerrar">×</button>
        </header>
        <div className="org-owner-form">
          <div className="org-owner-modes" role="group" aria-label="Tipo de cuenta">
            <button type="button" className="org-button org-button--plain" disabled={busy}
              aria-pressed={mode === 'create'} onClick={() => { setMode('create'); resetFeedback() }}>Crear cuenta</button>
            <button type="button" className="org-button org-button--plain" disabled={busy}
              aria-pressed={mode === 'link'} onClick={() => { setMode('link'); resetFeedback() }}>Vincular existente</button>
          </div>

          {mode === 'create' && (
            <label className="org-field">
              Nombre
              <input name="name" autoComplete="name" maxLength={255} required aria-invalid={Boolean(errors.name)} />
              {errors.name && <small>{errors.name[0]}</small>}
            </label>
          )}
          <label className="org-field">
            Correo electrónico
            <input type="email" name="email" value={email} autoComplete="off" maxLength={255} required
              readOnly={busy} aria-invalid={Boolean(errors.email)}
              onChange={(event) => { setEmail(event.target.value); resetFeedback() }} />
            {errors.email && <small>{errors.email[0]}</small>}
          </label>
          {mode === 'create' && (
            <>
              <label className="org-field">
                Contraseña inicial
                <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required aria-invalid={Boolean(errors.password)} />
                {errors.password && <small>{errors.password[0]}</small>}
              </label>
              <label className="org-field">
                Confirmar contraseña
                <input name="password_confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
              </label>
            </>
          )}
          {account && (
            <div className="org-owner-result" role="status">
              <strong>{account.data.name}</strong>
              <span>{account.data.email}</span>
              {account.is_owner && <span>Ya es propietario de esta organización.</span>}
            </div>
          )}
          {mutation.isError && (
            <p className="org-owner-error" role="alert">
              {mutation.error instanceof AdminApiError
                ? errors.user_id?.[0] ?? 'Revisa los datos e inténtalo de nuevo.'
                : 'No se pudo completar la operación. Inténtalo de nuevo.'}
            </p>
          )}
        </div>
        <footer className="org-dialog__footer">
          <button className="org-button org-button--plain" type="button" disabled={busy} onClick={onClose}>Cancelar</button>
          <button className="org-button org-button--primary" type="submit" disabled={busy || Boolean(account?.is_owner)}>
            {busy ? 'Procesando…' : submitLabel}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
