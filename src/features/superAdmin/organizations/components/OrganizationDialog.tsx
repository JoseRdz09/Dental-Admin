import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { AdminApiError } from '../../../../lib/adminApi'
import { isSessionError, organizationKeys } from '../queries/organizationQueries'
import { saveOrganization, setOrganizationStatus } from '../services/organizationsApi'
import type { Organization, OrganizationDetails } from '../types/organization'

export type OrganizationDialogMode =
  | { kind: 'create' }
  | { kind: 'edit' | 'status'; organization: Organization }

const fields = [
  { key: 'name', label: 'Nombre de la organización', limit: 255, wide: true },
  { key: 'tax_id', label: 'RFC o identificación fiscal', limit: 20 },
  { key: 'email', label: 'Correo electrónico', limit: 150, inputMode: 'email' },
  { key: 'phone', label: 'Teléfono', limit: 10, inputMode: 'tel' },
  { key: 'website', label: 'Sitio web', limit: 255, inputMode: 'url' },
  { key: 'city', label: 'Ciudad', limit: 100 },
  { key: 'state', label: 'Estado', limit: 100 },
  { key: 'country', label: 'País', limit: 100 },
  { key: 'logo_url', label: 'URL del logotipo', limit: 255, inputMode: 'url' },
  { key: 'address', label: 'Dirección', wide: true },
] satisfies {
  key: keyof OrganizationDetails
  label: string
  limit?: number
  wide?: boolean
  inputMode?: 'email' | 'tel' | 'url'
}[]

interface Props {
  mode: OrganizationDialogMode
  onClose: () => void
  onSaved: (message: string, createdId?: number) => void
  onSessionExpired: () => void
}

export function OrganizationDialog({ mode, onClose, onSaved, onSessionExpired }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const queryClient = useQueryClient()
  const organization = mode.kind === 'create' ? undefined : mode.organization
  const disabling = mode.kind === 'status' && mode.organization.is_active
  const title = mode.kind === 'status'
    ? disabling ? 'Desactivar organización' : 'Activar organización'
    : mode.kind === 'create' ? 'Nueva organización' : 'Editar organización'
  const mutation = useMutation({
    mutationFn: (details: Partial<OrganizationDetails>) => mode.kind === 'status'
      ? setOrganizationStatus(mode.organization.id, !mode.organization.is_active)
      : saveOrganization(details, organization?.id),
    onSuccess: async ({ data }) => {
      const refreshLists = queryClient.invalidateQueries({ queryKey: organizationKeys.lists })
      if (mode.kind === 'create') return refreshLists

      await Promise.all([
        refreshLists,
        queryClient.invalidateQueries({ queryKey: organizationKeys.owners(String(data.id)), exact: true }),
      ])
    },
  })
  const saving = mutation.isPending
  const fieldErrors = mutation.error instanceof AdminApiError ? mutation.error.fields : {}

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    let details: Partial<OrganizationDetails> = {}
    if (mode.kind !== 'status') {
      const form = new FormData(event.currentTarget)
      const changes = fields.flatMap(({ key }) => {
        const value = String(form.get(key) ?? '').trim()
        const previous = organization?.[key] ?? ''
        return !organization || value !== previous ? [[key, value || null]] : []
      })

      if (mode.kind === 'edit' && changes.length === 0) {
        onSaved('Organización actualizada.')
        return
      }
      details = Object.fromEntries(changes)
    }

    mutation.mutate(details, {
      onSuccess: ({ data }) => {
        switch (mode.kind) {
          case 'status':
            onSaved(disabling ? 'Organización desactivada.' : 'Organización activada.')
            break
          case 'create':
            onSaved('Organización creada.', data.id)
            break
          case 'edit':
            onSaved('Organización actualizada.')
            break
        }
      },
      onError: (error) => {
        if (isSessionError(error)) onSessionExpired()
      },
    })
  }

  return (
    <dialog
      ref={dialog}
      className={mode.kind === 'status' ? 'org-dialog org-dialog--small' : 'org-dialog'}
      aria-labelledby="org-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <form onSubmit={submit}>
        <header className="org-dialog__header">
          <div>
            <h2 id="org-dialog-title">{title}</h2>
            {mode.kind === 'create' && <p>El nombre es el único campo obligatorio.</p>}
          </div>
          <button type="button" className="org-close" onClick={onClose} disabled={saving} aria-label="Cerrar">×</button>
        </header>
        {mode.kind === 'status' ? (
          <p className="org-dialog__description">
            {disabling
              ? <>Se suspenderá el acceso a las clínicas de <strong>{mode.organization.name}</strong>. Sus datos se conservarán.</>
              : <>Se restablecerá el acceso a <strong>{mode.organization.name}</strong> para sus usuarios autorizados.</>}
          </p>
        ) : (
          <div className="org-form-grid">
            {fields.map(({ key, label, limit, wide, inputMode }) => {
              const value = organization?.[key] ?? (mode.kind === 'create' && key === 'country' ? 'México' : '')
              const fieldError = fieldErrors[key]?.[0]
              const inputProps = {
                id: `org-field-${key}`,
                name: key,
                defaultValue: value,
                'aria-invalid': Boolean(fieldError),
                'aria-describedby': fieldError ? `org-error-${key}` : undefined,
              }

              return (
                <label key={key} className={wide ? 'org-field org-field--wide' : 'org-field'}>
                  <span>{label}{key === 'name' ? ' *' : ''}</span>
                  {key === 'address' ? <textarea {...inputProps} rows={2} /> : (
                    <input {...inputProps} required={key === 'name'} autoFocus={key === 'name'} maxLength={limit} inputMode={inputMode} />
                  )}
                  {fieldError && <small id={`org-error-${key}`}>{fieldError}</small>}
                </label>
              )
            })}
          </div>
        )}
        {mutation.isError && <p className="org-dialog__error" role="alert">No se pudo guardar. Revisa los datos e inténtalo de nuevo.</p>}
        <footer className="org-dialog__footer">
          <button className="org-button org-button--plain" type="button" onClick={onClose} disabled={saving}>Cancelar</button>
          <button className={disabling ? 'org-button org-button--danger' : 'org-button org-button--primary'} type="submit" disabled={saving}>
            {saving ? 'Guardando…' : mode.kind === 'status' ? disabling ? 'Desactivar' : 'Activar' : 'Guardar organización'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
