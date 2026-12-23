import { adminMutation, adminRequest } from '../../../../lib/adminApi'
import type { OrganizationOwners, OwnerAccount, OwnerLookup } from '../types/organizationOwner'

export function listOwners(organizationId: string, signal: AbortSignal) {
  return adminRequest<OrganizationOwners>(`organizations/${organizationId}/owners`, { signal })
}

export function createOwner(
  organizationId: string,
  input: { name: string; email: string; password: string; password_confirmation: string },
) {
  return adminMutation<{ data: OwnerAccount }>(`organizations/${organizationId}/owners`, 'POST', input)
}

export function findOwnerAccount(organizationId: string, email: string) {
  return adminMutation<OwnerLookup>(`organizations/${organizationId}/owners/lookup`, 'POST', { email })
}

export function linkOwner(organizationId: string, userId: number) {
  return adminMutation<{ data: OwnerAccount }>(`organizations/${organizationId}/owners/link`, 'POST', { user_id: userId })
}
