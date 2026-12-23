import { queryOptions } from '@tanstack/react-query'
import { AdminApiError } from '../../../../lib/adminApi'
import { listOwners } from '../services/organizationOwnersApi'
import { listOrganizations } from '../services/organizationsApi'
import type { OrganizationQuery } from '../types/organization'

const organizationLists = ['organizations', 'list'] as const

export const organizationKeys = {
  lists: organizationLists,
  list: (filters: OrganizationQuery) => [...organizationLists, filters] as const,
  owners: (organizationId: string) => ['organizations', 'owners', organizationId] as const,
}

export function organizationsQuery(filters: OrganizationQuery) {
  return queryOptions({
    queryKey: organizationKeys.list(filters),
    queryFn: ({ signal }) => listOrganizations(filters, signal),
    placeholderData: (previousData, previousQuery) => {
      const previousFilters = previousQuery?.queryKey[2]
      if (previousFilters?.search === filters.search && previousFilters.status === filters.status) {
        return previousData
      }
    },
  })
}

export function organizationOwnersQuery(organizationId: string) {
  return queryOptions({
    queryKey: organizationKeys.owners(organizationId),
    queryFn: ({ signal }) => listOwners(organizationId, signal),
  })
}

export function isSessionError(error: unknown) {
  return error instanceof AdminApiError && (error.status === 401 || error.status === 403)
}
