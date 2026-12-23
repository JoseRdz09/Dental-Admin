import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AdminApiError } from '../../../../lib/adminApi'
import { isSessionError } from '../../organizations/queries/organizationQueries'
import { planLists } from '../queries/planQueries'
import { savePlan, setPlanStatus } from '../services/plansApi'
import type { PlanCatalog, PlanDetails, PlanDialogMode } from '../types/plan'

interface LimitInput {
  id: number
  label: string
  quantity: string
  unlimited: boolean
}

interface Props {
  mode: PlanDialogMode
  catalog: PlanCatalog
  onClose: () => void
  onSaved: (message: string, created: boolean) => void
  onSessionExpired: () => void
}

const prices = [{ key: 'monthly_price', label: 'Precio mensual' }, { key: 'annual_price', label: 'Precio anual' }] as const

export function PlanDialog({ mode, catalog, onClose, onSaved, onSessionExpired }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const queryClient = useQueryClient()
  const plan = mode.kind === 'create' ? undefined : mode.plan
  const nextLimitId = useRef(plan?.limits.length ?? 0)
  const [limits, setLimits] = useState<LimitInput[]>(() => plan?.limits.map(({ label, value }, id) => ({
    id,
    label,
    quantity: value === null ? '' : String(value),
    unlimited: value === null,
  })) ?? [])
  const statusAction = plan?.is_active ? 'Desactivar' : 'Activar'
  const title = mode.kind === 'status' ? `${statusAction} plan` : plan ? 'Editar plan' : 'Nuevo plan'

  const mutation = useMutation({
    mutationFn: (form: FormData) => {
      if (mode.kind === 'status') return setPlanStatus(mode.plan.id, !mode.plan.is_active)

      const value = (field: string) => String(form.get(field) ?? '').trim()
      const details: PlanDetails = {
        name: value('name'),
        description: value('description') || null,
        monthly_price: value('monthly_price') || null,
        annual_price: value('annual_price') || null,
        entitlements: {
          modules: Object.fromEntries(Object.keys(catalog.modules).map((key) => [key, form.has(`module-${key}`)])),
          limits: Object.fromEntries(Object.keys(catalog.limits).map((key) => {
            const quantity = value(`quota-${key}`)
            return [key, quantity === '' ? null : Number(quantity)]
          })),
        },
        features: value('features').split(/\r?\n/).map((feature) => feature.trim()).filter(Boolean),
        limits: limits.map(({ label, quantity, unlimited }) => ({
          label: label.trim(),
          value: unlimited ? null : Number(quantity),
        })),
      }
      return savePlan(details, plan?.id)
    },
    onSuccess: async ({ data }) => {
      await queryClient.invalidateQueries({ queryKey: planLists })
      const message = mode.kind === 'status'
        ? data.is_active ? 'Plan activado.' : 'Plan desactivado.'
        : mode.kind === 'create' ? 'Plan creado.' : 'Plan actualizado.'
      onSaved(message, mode.kind === 'create')
    },
    onError: (error) => {
      if (isSessionError(error)) onSessionExpired()
    },
  })
  const saving = mutation.isPending
  const errors = mutation.error instanceof AdminApiError ? mutation.error.fields : {}
  const entitlementError = Object.entries(errors).find(([key]) => key === 'entitlements' || key.startsWith('entitlements.'))?.[1][0]
  const featureError = Object.entries(errors).find(([key]) => key === 'features' || key.startsWith('features.'))?.[1][0]
  const limitError = Object.entries(errors).find(([key]) => key === 'limits' || key.startsWith('limits.'))?.[1][0]

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function updateLimit(id: number, change: Partial<Omit<LimitInput, 'id'>>) {
    setLimits((current) => current.map((limit) => limit.id === id ? { ...limit, ...change } : limit))
  }

  function addLimit() {
    const id = nextLimitId.current++
    setLimits((current) => [...current, { id, label: '', quantity: '', unlimited: false }])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!saving) mutation.mutate(new FormData(event.currentTarget))
  }

  return (
    <dialog ref={dialog} className="plan-dialog" aria-labelledby="plan-dialog-title" onCancel={(event) => {
      event.preventDefault()
      if (!saving) onClose()
    }}>
      <form onSubmit={submit}>
        <header className="plan-dialog__header">
          <h2 id="plan-dialog-title">{title}</h2>
          <button className="plan-icon-button" type="button" aria-label="Cerrar" disabled={saving} onClick={onClose}>×</button>
        </header>
        {mode.kind === 'status' ? (
          <p className="plan-dialog__status">Confirma si quieres {statusAction.toLowerCase()} <strong>{mode.plan.name}</strong> en el catálogo.</p>
        ) : (
          <fieldset className="plan-editor" disabled={saving}>
            <label className="plan-field">
              <span>Nombre del plan</span>
              <input name="name" required maxLength={120} defaultValue={plan?.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'plan-name-error' : undefined} />
              {errors.name && <small id="plan-name-error">{errors.name[0]}</small>}
            </label>
            <label className="plan-field">
              <span>Descripción (opcional)</span>
              <textarea name="description" rows={2} maxLength={500} defaultValue={plan?.description ?? ''} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'plan-description-error' : undefined} />
              {errors.description && <small id="plan-description-error">{errors.description[0]}</small>}
            </label>
            <fieldset className="plan-editor-group" aria-describedby="plan-price-help">
              <legend>Precios en MXN</legend>
              <p className="plan-muted" id="plan-price-help">Ingresa al menos un precio. Usa 0 para un precio gratuito.</p>
              <div className="plan-price-fields">
                {prices.map(({ key, label }) => (
                  <label key={key} className="plan-field">
                    <span>{label}</span>
                    <input type="number" name={key} min={0} max={99999999.99} step={0.01} defaultValue={plan?.[key] ?? ''} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `plan-${key}-error` : undefined} />
                    {errors[key] && <small id={`plan-${key}-error`}>{errors[key][0]}</small>}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="plan-editor-group">
              <legend>Módulos del plan</legend>
              <div className="plan-module-grid">
                {Object.entries(catalog.modules).map(([key, label]) => (
                  <label className="plan-check" key={key}>
                    <input type="checkbox" name={`module-${key}`} defaultChecked={plan?.entitlements?.modules[key] ?? true} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="plan-editor-group" aria-describedby="plan-quotas-help">
              <legend>Límites de uso</legend>
              <p className="plan-muted" id="plan-quotas-help">Deja la cantidad vacía para uso ilimitado. Usa 0 para impedir nuevas altas.</p>
              {Object.entries(catalog.limits).map(([key, { label, scope }]) => {
                const error = errors[`entitlements.limits.${key}`]?.[0]
                return (
                  <label className="plan-quota-row" key={key}>
                    <span>{label}<small className="plan-muted">{scope}</small></span>
                    <input type="number" name={`quota-${key}`} min={0} max={2147483647} step={1}
                      defaultValue={plan?.entitlements?.limits[key] ?? ''} placeholder="Sin límite"
                      aria-invalid={Boolean(error)} aria-describedby={error ? `plan-quota-error-${key}` : undefined} />
                    {error && <small id={`plan-quota-error-${key}`}>{error}</small>}
                  </label>
                )
              })}
            </fieldset>
            {entitlementError && <p className="plan-field-error" role="alert">{entitlementError}</p>}
            <details className="plan-catalog-notes" open={Boolean(featureError || limitError) || undefined}>
              <summary>Información comercial del plan</summary>
              <div className="plan-catalog-notes__fields">
                <label className="plan-field">
                  <span>Descripción de funcionalidades</span>
                  <textarea name="features" rows={4} defaultValue={plan?.features.join('\n')} aria-invalid={Boolean(featureError)} aria-describedby={featureError ? 'plan-features-help plan-features-error' : 'plan-features-help'} />
                  <small className="plan-muted" id="plan-features-help">Escribe una funcionalidad por línea.</small>
                  {featureError && <small id="plan-features-error">{featureError}</small>}
                </label>
                <fieldset className="plan-editor-group">
                  <legend>Límites descriptivos</legend>
                  {limits.map((limit, index) => {
                    const labelError = errors[`limits.${index}.label`]?.[0]
                    const quantityError = errors[`limits.${index}.value`]?.[0]
                    return (
                      <div className="plan-limit-row" key={limit.id}>
                        <label className="plan-field">
                          <span>Recurso</span>
                          <input required maxLength={80} placeholder="Ej. Clínicas" value={limit.label} onChange={(event) => updateLimit(limit.id, { label: event.target.value })} aria-invalid={Boolean(labelError)} />
                        </label>
                        <label className="plan-field">
                          <span>Cantidad</span>
                          <input type="number" required={!limit.unlimited} disabled={limit.unlimited} min={0} max={2147483647} step={1} value={limit.unlimited ? '' : limit.quantity} onChange={(event) => updateLimit(limit.id, { quantity: event.target.value })} aria-invalid={Boolean(quantityError)} />
                        </label>
                        <label className="plan-check">
                          <input type="checkbox" checked={limit.unlimited} onChange={(event) => updateLimit(limit.id, { unlimited: event.target.checked })} />
                          Ilimitado
                        </label>
                        <button className="plan-icon-button" type="button" onClick={() => setLimits(limits.filter(({ id }) => id !== limit.id))} aria-label={`Quitar límite ${limit.label || index + 1}`}>×</button>
                      </div>
                    )
                  })}
                  {limitError && <p className="plan-field-error" role="alert">{limitError}</p>}
                  <button className="plan-button" type="button" onClick={addLimit} disabled={limits.length >= 30}>Agregar límite</button>
                </fieldset>
              </div>
            </details>
          </fieldset>
        )}
        {mutation.isError && <p className="plan-dialog__error" role="alert">{mode.kind === 'status' ? 'No se pudo cambiar el estado del plan.' : 'No se pudo guardar el plan. Revisa los campos e inténtalo de nuevo.'}</p>}
        <footer className="plan-dialog__footer">
          <button className="plan-button" type="button" disabled={saving} onClick={onClose}>Volver</button>
          <button className="plan-button plan-button--primary" type="submit" disabled={saving}>
            {saving ? 'Guardando…' : mode.kind === 'status' ? statusAction : 'Guardar plan'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
