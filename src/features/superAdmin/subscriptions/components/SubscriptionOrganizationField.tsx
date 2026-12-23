import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { organizationsQuery } from '../../organizations/queries/organizationQueries'
import type { Subscription } from '../types/subscription'

interface Props {
  error?: string
  organization: Subscription['organization'] | undefined
  onChange: (organization: Subscription['organization'] | undefined) => void
}

export function SubscriptionOrganizationField({ error, organization, onChange }: Props) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, isFetching, isError, isPlaceholderData, refetch } = useQuery(organizationsQuery({
    search: search.trim(),
    status: 'all',
    page,
  }))
  const options = data?.data ?? []
  const includeSelected = organization && !options.some(({ id }) => id === organization.id)

  return (
    <div className="subscription-organization org-field--wide">
      <label className="org-field">
        <span>Buscar organización</span>
        <input type="search" value={search} maxLength={150} onChange={(event) => {
          setSearch(event.target.value)
          setPage(1)
        }} />
      </label>
      <label className="org-field">
        <span>Organización</span>
        <select
          required
          value={organization?.id ?? ''}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'subscription-organization-error' : undefined}
          onChange={(event) => onChange(options.find(({ id }) => id === Number(event.target.value)))}
        >
          <option value="">Selecciona una organización</option>
          {includeSelected && <option value={organization.id}>{organization.name}</option>}
          {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {error && <small id="subscription-organization-error">{error}</small>}
      </label>
      {isFetching && <small role="status">Cargando organizaciones…</small>}
      {isError && (
        <div className="subscription-picker-pages">
          <small role="alert">No se pudieron buscar organizaciones.</small>
          <button className="org-button org-button--plain" type="button" onClick={() => void refetch()}>Reintentar</button>
        </div>
      )}
      {data && data.pagination.total === 0 && !isFetching && <small>No hay organizaciones para esta búsqueda.</small>}
      {data && data.pagination.pages > 1 && (
        <div className="subscription-picker-pages">
          <small>Página {data.pagination.page} de {data.pagination.pages}</small>
          <button className="org-button org-button--plain" type="button" disabled={page === 1 || isPlaceholderData} onClick={() => setPage(page - 1)}>Anterior</button>
          <button className="org-button org-button--plain" type="button" disabled={page >= data.pagination.pages || isPlaceholderData} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}
    </div>
  )
}
