import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import '../css/organizations.css'
import { OrganizationDialog } from '../components/OrganizationDialog'
import type { OrganizationDialogMode } from '../components/OrganizationDialog'
import { organizationsQuery } from '../queries/organizationQueries'
import type { OrganizationQuery, OrganizationStatus } from '../types/organization'

const initialQuery: OrganizationQuery = { search: '', status: 'all', page: 1 }
const number = new Intl.NumberFormat('es-MX')

interface Props {
  onSessionExpired: () => void
}

export function OrganizationsPage({ onSessionExpired }: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<OrganizationDialogMode>()
  const [notice, setNotice] = useState<{ message: string; createdId?: number }>()
  const { data, isError, isFetching, isPending, isPlaceholderData, refetch } = useQuery(organizationsQuery(query))
  const counts = data?.counts

  if (data && !isPlaceholderData && query.page > data.pagination.pages) {
    setQuery({ ...query, page: data.pagination.pages })
  }

  useEffect(() => {
    document.title = 'Dental Admin | Organizaciones'
    return () => { document.title = 'Dental Admin | Iniciar sesión' }
  }, [])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery({ ...query, search: search.trim(), page: 1 })
  }

  function saveFinished(message: string, createdId?: number) {
    setDialog(undefined)
    setNotice({ message, createdId })
    if (createdId !== undefined) {
      setSearch('')
      setQuery(initialQuery)
    }
  }

  return (
    <>
      <main className="org-main" id="organizaciones" tabIndex={-1}>
        <header className="org-heading">
          <div>
            <h1>Organizaciones</h1>
            <p>Administra las organizaciones de la plataforma y su estado de acceso.</p>
          </div>
          <button className="org-button org-button--primary" onClick={() => setDialog({ kind: 'create' })}>
            <span aria-hidden="true">＋</span> Nueva organización
          </button>
        </header>

        <dl className="org-metrics">
          <div className="org-metric org-metric--total">
            <dt>Organizaciones</dt><dd>{counts ? number.format(counts.total) : '—'}</dd>
          </div>
          <div className="org-metric">
            <dt><span className="org-dot org-dot--active" /> Activas</dt><dd>{counts ? number.format(counts.active) : '—'}</dd>
          </div>
          <div className="org-metric">
            <dt><span className="org-dot" /> Inactivas</dt><dd>{counts ? number.format(counts.inactive) : '—'}</dd>
          </div>
        </dl>

        {notice && (
          <div className="org-notice">
            <p role="status">{notice.message}</p>
            {notice.createdId !== undefined && <Link className="org-button org-button--plain" to={`${notice.createdId}/usuarios`}>Asignar propietario</Link>}
            <button className="org-close" onClick={() => setNotice(undefined)} aria-label="Cerrar mensaje">×</button>
          </div>
        )}

        <section className="org-directory" aria-label="Directorio de organizaciones">
          <div className="org-toolbar">
            <form className="org-search" onSubmit={submitSearch}>
              <label className="org-search__field">
                <span className="org-magnifier" aria-hidden="true" />
                <input type="search" aria-label="Buscar organizaciones" placeholder="Nombre, RFC, correo o ciudad" maxLength={150} value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <button className="org-button org-button--plain" type="submit">Buscar</button>
              {query.search && (
                <button className="org-button org-button--plain" type="button" onClick={() => { setSearch(''); setQuery({ ...query, search: '', page: 1 }) }}>
                  Limpiar
                </button>
              )}
            </form>
            <label className="org-filter">
              <span>Estado</span>
              <select value={query.status} onChange={(event) => setQuery({ ...query, status: event.target.value as OrganizationStatus, page: 1 })}>
                <option value="all">Todas</option>
                <option value="active">Activas</option>
                <option value="inactive">Inactivas</option>
              </select>
            </label>
          </div>

          {(isPending || isPlaceholderData) && <p className="org-empty" role="status">Cargando organizaciones…</p>}
          {isError && (
            <div className="org-empty">
              <p role="alert">{data ? 'No se pudieron actualizar las organizaciones.' : 'No se pudieron cargar las organizaciones.'}</p>
              <button className="org-button org-button--plain" disabled={isFetching} onClick={() => void refetch()}>Reintentar</button>
            </div>
          )}
          {data && (data.data.length === 0 ? (
            <div className="org-empty">
              <strong>{query.search || query.status !== 'all' ? 'No hay coincidencias' : 'Todavía no hay organizaciones'}</strong>
              <p>{query.search || query.status !== 'all' ? 'Prueba otra búsqueda o cambia el filtro de estado.' : 'Crea una organización para comenzar.'}</p>
            </div>
          ) : (
            <>
              <table className="org-table">
                <thead>
                  <tr>
                    <th scope="col">Organización</th>
                    <th scope="col" className="org-location">Ubicación</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className="org-table__actions">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((organization) => {
                    const location = [organization.city, organization.state, organization.country].filter(Boolean).join(', ')
                    return (
                      <tr key={organization.id}>
                        <th scope="row">
                          <div className="org-identity">
                            <span className="org-identity__avatar" aria-hidden="true">{organization.name.slice(0, 2).toUpperCase()}</span>
                            <div><strong>{organization.name}</strong>{(organization.email || organization.tax_id) && <small>{organization.email ?? organization.tax_id}</small>}</div>
                          </div>
                        </th>
                        <td className="org-location">{location || '—'}</td>
                        <td><span className={organization.is_active ? 'org-status org-status--active' : 'org-status'}><span className="org-dot" />{organization.is_active ? 'Activa' : 'Inactiva'}</span></td>
                        <td>
                          <div className="org-row-actions">
                            <Link className="org-button org-button--plain" to={`${organization.id}/usuarios`} aria-label={`Usuarios de ${organization.name}`}>Usuarios</Link>
                            <button className="org-button org-button--plain" onClick={() => setDialog({ kind: 'edit', organization })} aria-label={`Editar ${organization.name}`}>Editar</button>
                            <button className="org-button org-button--plain" onClick={() => setDialog({ kind: 'status', organization })} aria-label={`${organization.is_active ? 'Desactivar' : 'Activar'} ${organization.name}`}>
                              {organization.is_active ? 'Desactivar' : 'Activar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <footer className="org-pagination">
                <span>{data.pagination.from}–{data.pagination.to} de {number.format(data.pagination.total)}</span>
                <div>
                  <button className="org-button org-button--plain" disabled={isPlaceholderData || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Anterior</button>
                  <button className="org-button org-button--plain" disabled={isPlaceholderData || query.page >= data.pagination.pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Siguiente</button>
                </div>
              </footer>
            </>
          ))}
        </section>
      </main>

      {dialog && <OrganizationDialog mode={dialog} onClose={() => setDialog(undefined)} onSaved={saveFinished} onSessionExpired={onSessionExpired} />}
    </>
  )
}
