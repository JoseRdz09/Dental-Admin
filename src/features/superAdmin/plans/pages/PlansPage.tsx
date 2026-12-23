import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { PlanCard } from '../components/PlanCard'
import { PlanDialog } from '../components/PlanDialog'
import { plansQuery } from '../queries/planQueries'
import type { PlanDialogMode, PlanFilters } from '../types/plan'
import '../css/plans.css'

const initialFilters: PlanFilters = { search: '', status: 'all', page: 1 }

export function PlansPage({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [filters, setFilters] = useState(initialFilters)
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<PlanDialogMode>()
  const [notice, setNotice] = useState('')
  const { data, isPending, isError, isFetching, refetch } = useQuery(plansQuery(filters))

  if (data && filters.page > data.pagination.pages) setFilters({ ...filters, page: data.pagination.pages })

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Dental Admin | Planes'
    return () => { document.title = previousTitle }
  }, [])

  function searchPlans(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilters({ ...filters, search: search.trim(), page: 1 })
  }

  function saved(message: string, created: boolean) {
    setDialog(undefined)
    setNotice(message)
    if (created) {
      setFilters(initialFilters)
      setSearch('')
    }
  }

  return (
    <main className="plans-page">
      <header className="plans-heading">
        <div>
          <h1>Planes</h1>
          <p>Administra los precios, las funcionalidades y los límites de cada plan.</p>
        </div>
        <button className="plan-button plan-button--primary" disabled={!data} onClick={() => setDialog({ kind: 'create' })}>Nuevo plan</button>
      </header>
      {notice && (
        <div className="plans-notice">
          <p role="status">{notice}</p>
          <button type="button" className="plan-icon-button" onClick={() => setNotice('')} aria-label="Cerrar mensaje">×</button>
        </div>
      )}
      <section aria-label="Catálogo de planes">
        <div className="plans-toolbar">
          <form className="plans-search" onSubmit={searchPlans}>
            <input type="search" aria-label="Buscar por nombre del plan" placeholder="Buscar por nombre" maxLength={120} value={search} onChange={(event) => setSearch(event.target.value)} />
            <button className="plan-button" type="submit">Buscar</button>
            {filters.search && <button type="button" className="plan-button" onClick={() => {
              setSearch('')
              setFilters({ ...filters, search: '', page: 1 })
            }}>Limpiar</button>}
          </form>
          <label className="plans-filter">
            Estado
            <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value as PlanFilters['status'], page: 1 })}>
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </label>
        </div>
        {isPending && <p className="plans-empty" role="status">Cargando planes…</p>}
        {isError && (
          <div className="plans-empty">
            <p role="alert">No se pudieron cargar los planes.</p>
            <button className="plan-button" disabled={isFetching} onClick={() => void refetch()}>Reintentar</button>
          </div>
        )}
        {data && (data.data.length === 0 ? (
          <p className="plans-empty">{filters.search || filters.status !== 'all' ? 'No hay planes que coincidan con la búsqueda.' : 'Aún no hay planes registrados.'}</p>
        ) : (
          <>
            <div className="plans-grid">
              {data.data.map((plan) => (
                <PlanCard key={plan.id} plan={plan} catalog={data.catalog} onEdit={() => setDialog({ kind: 'edit', plan })} onChangeStatus={() => setDialog({ kind: 'status', plan })} />
              ))}
            </div>
            <footer className="plans-pagination">
              <span>{data.pagination.from}–{data.pagination.to} de {data.pagination.total} planes</span>
              <div>
                <button className="plan-button" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Anterior</button>
                <button className="plan-button" disabled={filters.page >= data.pagination.pages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Siguiente</button>
              </div>
            </footer>
          </>
        ))}
      </section>
      {dialog && data && <PlanDialog mode={dialog} catalog={data.catalog} onClose={() => setDialog(undefined)} onSaved={saved} onSessionExpired={onSessionExpired} />}
    </main>
  )
}
