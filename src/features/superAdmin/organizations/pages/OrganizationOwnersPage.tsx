import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import '../css/organizations.css'
import { AdminApiError } from '../../../../lib/adminApi'
import { OrganizationOwnerDialog } from '../components/OrganizationOwnerDialog'
import { organizationOwnersQuery } from '../queries/organizationQueries'

export function OrganizationOwnersPage({ onSessionExpired }: { onSessionExpired: () => void }) {
  const { organizationId } = useParams()

  if (!organizationId || !/^[1-9]\d{0,18}$/.test(organizationId)) {
    return (
      <main className="org-main">
        <Link className="org-back" to="/organizaciones">← Organizaciones</Link>
        <p role="alert">No se encontró la organización.</p>
      </main>
    )
  }

  return <OrganizationOwners key={organizationId} organizationId={organizationId} onSessionExpired={onSessionExpired} />
}

function OrganizationOwners({ organizationId, onSessionExpired }: { organizationId: string; onSessionExpired: () => void }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const owners = useQuery(organizationOwnersQuery(organizationId))
  const notFound = owners.error instanceof AdminApiError && owners.error.status === 404
  const data = notFound ? undefined : owners.data

  useEffect(() => {
    document.title = 'Dental Admin | Propietarios'
    return () => { document.title = 'Dental Admin | Iniciar sesión' }
  }, [])

  return (
    <main className="org-main">
      <Link className="org-back" to="/organizaciones"><span aria-hidden="true">←</span> Organizaciones</Link>
      <header className="org-heading">
        <div>
          <h1>Propietarios</h1>
          {data && <p>{data.organization.name}</p>}
        </div>
        <button type="button" className="org-button org-button--primary" disabled={!data} onClick={() => setDialogOpen(true)}>
          <span aria-hidden="true">＋</span> Asignar propietario
        </button>
      </header>
      {data?.organization.is_active === false && (
        <div className="org-notice"><p>La organización está inactiva. Los propietarios podrán acceder cuando se reactive.</p></div>
      )}
      {notice && (
        <div className="org-notice">
          <p role="status">{notice}</p>
          <button className="org-close" type="button" onClick={() => setNotice('')} aria-label="Cerrar mensaje">×</button>
        </div>
      )}
      <section className="org-directory" aria-label="Propietarios de la organización">
        {owners.isPending && <p className="org-empty" role="status">Cargando propietarios…</p>}
        {owners.isError && (
          <div className="org-empty">
            <p role="alert">
              {notFound ? 'No se encontró la organización.' : data ? 'No se pudieron actualizar los propietarios.' : 'No se pudieron cargar los propietarios.'}
            </p>
            <button type="button" className="org-button org-button--plain" disabled={owners.isFetching} onClick={() => void owners.refetch()}>Reintentar</button>
          </div>
        )}
        {data && (data.owners.length === 0 ? (
          <div className="org-empty">
            <strong>Esta organización aún no tiene propietarios</strong>
            <p>Asigna un propietario para que pueda gestionar sus clínicas.</p>
          </div>
        ) : (
          <table className="org-table">
            <thead>
              <tr><th scope="col">Propietario</th><th scope="col">Estado de la cuenta</th></tr>
            </thead>
            <tbody>
              {data.owners.map((owner) => (
                <tr key={owner.id}>
                  <th scope="row">
                    <div className="org-identity">
                      <span className="org-identity__avatar" aria-hidden="true">{owner.name.slice(0, 2).toUpperCase()}</span>
                      <div><strong>{owner.name}</strong><small>{owner.email}</small></div>
                    </div>
                  </th>
                  <td>
                    <span className={owner.is_active ? 'org-status org-status--active' : 'org-status'}>
                      <span className="org-dot" />{owner.is_active ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </section>
      {dialogOpen && (
        <OrganizationOwnerDialog
          organizationId={organizationId}
          onClose={() => setDialogOpen(false)}
          onSaved={(message) => {
            setDialogOpen(false)
            setNotice(message)
          }}
          onSessionExpired={onSessionExpired}
        />
      )}
    </main>
  )
}
