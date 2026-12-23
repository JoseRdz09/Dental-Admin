export interface OrganizationDetails {
  name: string
  tax_id: string | null
  email: string | null
  phone: string | null
  website: string | null
  logo_url: string | null
  address: string | null
  city: string | null
  state: string | null
  country: string | null
}

export interface Organization extends OrganizationDetails {
  id: number
  is_active: boolean
}

export type OrganizationStatus = 'all' | 'active' | 'inactive'

export interface OrganizationQuery {
  search: string
  status: OrganizationStatus
  page: number
}

export interface OrganizationList {
  data: Organization[]
  counts: { total: number; active: number; inactive: number }
  pagination: { page: number; pages: number; total: number; from: number | null; to: number | null }
}
