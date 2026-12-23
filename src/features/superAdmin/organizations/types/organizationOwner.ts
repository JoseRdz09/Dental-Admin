import type { Organization } from './organization'

export interface OwnerAccount {
  id: number
  name: string
  email: string
  is_active: boolean
}

export interface OrganizationOwners {
  organization: Pick<Organization, 'id' | 'name' | 'is_active'>
  owners: OwnerAccount[]
}

export interface OwnerLookup {
  data: OwnerAccount
  is_owner: boolean
}
