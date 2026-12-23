import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AdminApiError } from '../../../../lib/adminApi'
import { isSessionError } from '../../organizations/queries/organizationQueries'
import { planOptionsQuery } from '../../plans/queries/planQueries'
import { subscriptionLists } from '../queries/subscriptionQueries'
import { assignSubscriptionPlan, cancelSubscription, createSubscription, renewSubscription } from '../services/subscriptionsApi'
import type { Subscription, SubscriptionDialogMode } from '../types/subscription'
import { SubscriptionOrganizationField } from './SubscriptionOrganizationField'

const actions = {
  create: { title: 'Nueva vigencia', submit: 'Guardar vigencia', success: 'Vigencia registrada.' },
  renew: { title: 'Renovar suscripción', submit: 'Confirmar renovación', success: 'Renovación registrada.' },
  assignPlan: { title: 'Asignar plan', submit: 'Guardar plan', success: 'Plan actualizado en la vigencia.' },
  cancel: { title: 'Cancelar vigencia', submit: 'Confirmar cancelación', success: 'Vigencia cancelada.' },
}

interface Props {
  mode: SubscriptionDialogMode
  onClose: () => void
  onSaved: (message: string) => void
  onSessionExpired: () => void
}

export function SubscriptionDialog({ mode, onClose, onSaved, onSessionExpired }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const queryClient = useQueryClient()
  const [organization, setOrganization] = useState<Subscription['organization']>()
  const [startsOn, setStartsOn] = useState(mode.kind === 'create' ? mode.today : mode.kind === 'renew' ? mode.startsOn : '')
  const currentPlan = mode.kind === 'create' ? null : mode.subscription.plan
  const [planId, setPlanId] = useState(currentPlan?.is_active ? String(currentPlan.id) : '')
  const plans = useQuery({ ...planOptionsQuery, enabled: mode.kind !== 'cancel' })
  const selectedPlan = plans.data?.data.find((plan) => String(plan.id) === planId)
  const action = actions[mode.kind]
  const title = mode.kind === 'assignPlan' && currentPlan ? 'Cambiar plan' : action.title

  const mutation = useMutation({
    mutationFn: (form: FormData) => {
      if (mode.kind === 'cancel') return cancelSubscription(mode.subscription.id, String(form.get('cancellation_reason')).trim())

      const selectedPlanId = Number(form.get('plan_id'))
      if (mode.kind === 'assignPlan') return assignSubscriptionPlan(mode.subscription.id, selectedPlanId)

      const endsOn = String(form.get('ends_on'))
      if (mode.kind === 'renew') return renewSubscription(mode.subscription.id, selectedPlanId, endsOn)

      return createSubscription(Number(organization?.id), selectedPlanId, startsOn, endsOn)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionLists })
      onSaved(action.success)
    },
    onError: (error) => {
      if (isSessionError(error)) onSessionExpired()
      if (error instanceof AdminApiError && error.fields.plan_id) {
        void queryClient.invalidateQueries({ queryKey: planOptionsQuery.queryKey })
      }
    },
  })
  const errors = mutation.error instanceof AdminApiError ? mutation.error.fields : {}
  const saving = mutation.isPending
  const canSubmit = !saving && (mode.kind === 'cancel' || Boolean(selectedPlan && !plans.isError))
    && (mode.kind !== 'create' || Boolean(organization))

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    mutation.mutate(new FormData(event.currentTarget))
  }

  function errorAttributes(field: string) {
    return {
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? `subscription-error-${field}` : undefined,
    }
  }

  return (
    <dialog ref={dialog} className="org-dialog org-dialog--small" aria-labelledby="subscription-dialog-title" onCancel={(event) => {
      event.preventDefault()
      if (!saving) onClose()
    }}>
      <form onSubmit={submit}>
        <header className="org-dialog__header">
          <div>
            <h2 id="subscription-dialog-title">{title}</h2>
            {mode.kind !== 'create' && <p>{mode.subscription.organization.name}</p>}
          </div>
          <button type="button" className="org-close" onClick={onClose} disabled={saving} aria-label="Cerrar">×</button>
        </header>
        {mode.kind === 'cancel' && <p className="org-dialog__description">La cancelación se aplica de inmediato a esta vigencia.</p>}
        <div className="org-form-grid">
          {mode.kind === 'create' && <SubscriptionOrganizationField organization={organization} onChange={setOrganization} error={errors.organization_id?.[0]} />}
          {mode.kind !== 'cancel' && (
            <div className="org-field org-field--wide subscription-plan-field">
              <label htmlFor="subscription-plan">Plan</label>
              <select id="subscription-plan" name="plan_id" value={selectedPlan ? planId : ''} onChange={(event) => setPlanId(event.target.value)} disabled={!plans.data?.data.length || plans.isError || saving} required {...errorAttributes('plan_id')}>
                <option value="">Selecciona un plan</option>
                {plans.data?.data.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
              </select>
              {currentPlan && !currentPlan.is_active && <p>El plan actual ({currentPlan.name}) está inactivo.</p>}
              {plans.isPending && <p role="status">Cargando planes…</p>}
              {plans.isError && (
                <div>
                  <p role="alert">No se pudieron cargar los planes.</p>
                  <button className="org-button org-button--plain" type="button" disabled={plans.isFetching} onClick={() => void plans.refetch()}>Reintentar</button>
                </div>
              )}
              {plans.isSuccess && plans.data.data.length === 0 && <p>Crea o activa un plan en el catálogo para continuar.</p>}
              {errors.plan_id && <small id="subscription-error-plan_id">{errors.plan_id[0]}</small>}
            </div>
          )}
          {mode.kind === 'cancel' && (
            <label className="org-field org-field--wide">
              <span>Motivo de cancelación</span>
              <textarea name="cancellation_reason" required maxLength={500} rows={3} {...errorAttributes('cancellation_reason')} />
              {errors.cancellation_reason && <small id="subscription-error-cancellation_reason">{errors.cancellation_reason[0]}</small>}
            </label>
          )}
          {(mode.kind === 'create' || mode.kind === 'renew') && (
            <>
              <label className="org-field">
                <span>Inicio</span>
                <input type="date" name="starts_on" value={startsOn} min={mode.kind === 'create' ? mode.today : undefined} readOnly={mode.kind === 'renew'} onChange={(event) => setStartsOn(event.target.value)} required {...errorAttributes('starts_on')} />
                {errors.starts_on && <small id="subscription-error-starts_on">{errors.starts_on[0]}</small>}
              </label>
              <label className="org-field">
                <span>Vencimiento</span>
                <input type="date" name="ends_on" min={startsOn || undefined} required {...errorAttributes('ends_on')} />
                {errors.ends_on && <small id="subscription-error-ends_on">{errors.ends_on[0]}</small>}
              </label>
            </>
          )}
        </div>
        {mutation.isError && <p className="org-dialog__error" role="alert">{errors.subscription?.[0] ?? 'No se pudo guardar la vigencia. Revisa los datos e inténtalo de nuevo.'}</p>}
        <footer className="org-dialog__footer">
          <button className="org-button org-button--plain" type="button" onClick={onClose} disabled={saving}>Volver</button>
          <button className={mode.kind === 'cancel' ? 'org-button org-button--danger' : 'org-button org-button--primary'} type="submit" disabled={!canSubmit}>
            {saving ? 'Guardando…' : action.submit}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
