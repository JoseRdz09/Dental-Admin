import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import '../../organizations/css/organizations.css'
import '../css/subscriptions.css'
import { SubscriptionDialog } from '../components/SubscriptionDialog'
import { subscriptionsQuery } from '../queries/subscriptionQueries'
import type { SubscriptionDialogMode, SubscriptionStatus } from '../types/subscription'

const views = { periods: 'Vigencias', renewals: 'Renovaciones', cancellations: 'Cancelaciones' } as const
type View = keyof typeof views

const statusLabels: Record<SubscriptionStatus, string> = {
  scheduled: 'Programada',
  active: 'Vigente',
  expired: 'Vencida',
  cancelled: 'Cancelada',
}

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'UTC' })

function formatDate(date: string) {
  return dateFormat.format(new Date(date))
}

export function SubscriptionsPage({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [view, setView] = useState<View>('periods')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SubscriptionStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<SubscriptionDialogMode>()
  const [notice, setNotice] = useState('')
  const { data, isError, isFetching, isPending, refetch } = useQuery(subscriptionsQuery({
    search,
    status: view === 'cancellations' ? 'cancelled' : status,
    kind: view === 'renewals' ? 'renewal' : undefined,
    page,
  }))

  if (data && page > data.pagination.pages) setPage(data.pagination.pages)

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Dental Admin | Suscripciones'
    return () => { document.title = previousTitle }
  }, [])

  function selectView(next: View) {
    setPage(1)
    setStatus('all')
    setView(next)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  function saved(message: string) {
    const kind = dialog?.kind
    const nextView = dialog?.kind === 'cancel' ? 'cancellations' : dialog?.kind === 'renew' ? 'renewals' : 'periods'
    setDialog(undefined)
    setNotice(message)
    if (kind === 'assignPlan') return
    setSearch('')
    setSearchInput('')
    selectView(nextView)
  }

  return (
    <main className="org-main subscriptions-main">
      <header className="org-heading">
        <div>
          <h1>Suscripciones</h1>
          <p>Consulta y administra los periodos de suscripción por organización.</p>
        </div>
        <button className="org-button org-button--primary" disabled={!data} onClick={() => data && setDialog({ kind: 'create', today: data.today })}>Nueva vigencia</button>
      </header>

      {notice && (
        <div className="org-notice">
          <p role="status">{notice}</p>
          <button className="org-close" onClick={() => setNotice('')} aria-label="Cerrar mensaje">×</button>
        </div>
      )}

      <div className="subscription-views" role="group" aria-label="Vistas de suscripciones">
        {(Object.keys(views) as View[]).map((key) => (
          <button key={key} type="button" className={`org-button org-button--${view === key ? 'primary' : 'plain'}`} aria-pressed={view === key} onClick={() => selectView(key)}>
            {views[key]}
          </button>
        ))}
      </div>

      <section className="org-directory" aria-label={views[view]}>
        <div className="org-toolbar">
          <form className="org-search" onSubmit={submitSearch}>
            <label className="org-search__field">
              <span className="org-magnifier" aria-hidden="true" />
              <input type="search" aria-label="Buscar por organización" placeholder="Nombre de la organización" maxLength={150} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
            </label>
            <button className="org-button org-button--plain" type="submit">Buscar</button>
            {search && <button className="org-button org-button--plain" type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(1) }}>Limpiar</button>}
          </form>
          {view !== 'cancellations' && (
            <label className="org-filter">
              <span>Estado</span>
              <select value={status} onChange={(event) => { setStatus(event.target.value as SubscriptionStatus | 'all'); setPage(1) }}>
                <option value="all">Todos</option>
                {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          )}
        </div>

        {isPending && <p className="org-empty" role="status">Cargando suscripciones…</p>}
        {isError && (
          <div className="org-empty">
            <p role="alert">No se pudieron cargar las suscripciones.</p>
            <button className="org-button org-button--plain" disabled={isFetching} onClick={() => void refetch()}>Reintentar</button>
          </div>
        )}
        {data && (data.data.length === 0 ? (
          <p className="org-empty">{search || status !== 'all' ? 'No hay coincidencias.' : `Aún no hay ${views[view].toLowerCase()} registradas.`}</p>
        ) : (
          <>
            <div className="subscription-table-scroll" tabIndex={0} role="region" aria-label={`Tabla de ${views[view].toLowerCase()}`}>
              <table className="org-table subscription-table">
                <thead>
                  <tr>
                    <th scope="col">Organización</th>
                    <th scope="col">Plan</th>
                    <th scope="col">Inicio</th>
                    <th scope="col">Vencimiento</th>
                    <th scope="col">{view === 'cancellations' ? 'Cancelación' : 'Estado'}</th>
                    {view !== 'cancellations' && <th className="org-table__actions" scope="col">Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((subscription) => {
                    const { id, organization, plan, status, renewal_starts_on: renewalStart } = subscription
                    const canEdit = status === 'active' || status === 'scheduled'
                    const planAction = plan ? 'Cambiar plan' : 'Asignar plan'
                    return (
                      <tr key={id}>
                        <th scope="row">{organization.name}
                          <small className="subscription-detail">#{id}{subscription.renewed_from_id && ` · Renovación de #${subscription.renewed_from_id}`}</small>
                        </th>
                        <td>
                          {plan?.name ?? 'Sin plan'}
                          {plan && !plan.is_active && <small className="subscription-detail">Inactivo</small>}
                        </td>
                        <td><time dateTime={subscription.starts_on}>{formatDate(subscription.starts_on)}</time></td>
                        <td><time dateTime={subscription.ends_on}>{formatDate(subscription.ends_on)}</time></td>
                        <td>
                          {view === 'cancellations' && subscription.cancelled_at ? (
                            <><time dateTime={subscription.cancelled_at}>{formatDate(subscription.cancelled_at)}</time><small className="subscription-detail">{subscription.cancellation_reason}</small></>
                          ) : (
                            <span className={`org-status subscription-status--${status}`}><span className="org-dot" />{statusLabels[status]}</span>
                          )}
                        </td>
                        {view !== 'cancellations' && (
                          <td>
                            <div className="org-row-actions">
                              {canEdit && <button className="org-button org-button--plain" aria-label={`${planAction} en la vigencia #${id} de ${organization.name}`} onClick={() => setDialog({ kind: 'assignPlan', subscription })}>{planAction}</button>}
                              {renewalStart && <button className="org-button org-button--plain" aria-label={`Renovar vigencia #${id} de ${organization.name}`} onClick={() => setDialog({ kind: 'renew', subscription, startsOn: renewalStart })}>Renovar</button>}
                              {canEdit && <button className="org-button org-button--plain" aria-label={`Cancelar vigencia #${id} de ${organization.name}`} onClick={() => setDialog({ kind: 'cancel', subscription })}>Cancelar</button>}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <footer className="org-pagination">
              <span>{data.pagination.from}–{data.pagination.to} de {data.pagination.total}</span>
              <div>
                <button className="org-button org-button--plain" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
                <button className="org-button org-button--plain" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Siguiente</button>
              </div>
            </footer>
          </>
        ))}
      </section>
      {dialog && <SubscriptionDialog mode={dialog} onClose={() => setDialog(undefined)} onSaved={saved} onSessionExpired={onSessionExpired} />}
    </main>
  )
}
