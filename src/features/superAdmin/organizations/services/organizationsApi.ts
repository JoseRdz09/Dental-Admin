import { adminMutation, adminRequest } from '../../../../lib/adminApi'
import type { Organization, OrganizationDetails, OrganizationList, OrganizationQuery } from '../types/organization'

export function listOrganizations({ search, status, page }: OrganizationQuery, signal: AbortSignal) {
  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)
  if (status !== 'all') params.set('status', status)
  return adminRequest<OrganizationList>(`organizations?${params}`, { signal })
}

export function saveOrganization(details: Partial<OrganizationDetails>, id?: number) {
  return id === undefined
    ? adminMutation<{ data: Organization }>('organizations', 'POST', details)
    : adminMutation<{ data: Organization }>(`organizations/${id}`, 'PATCH', details)
}

export function setOrganizationStatus(id: number, isActive: boolean) {
  return adminMutation<{ data: Organization }>(`organizations/${id}/status`, 'PATCH', { is_active: isActive })
}
