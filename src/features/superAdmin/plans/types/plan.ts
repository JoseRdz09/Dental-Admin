export interface PlanLimit {
  label: string
  value: number | null
}

export interface PlanEntitlements {
  modules: Record<string, boolean>
  limits: Record<string, number | null>
}

export interface PlanCatalog {
  modules: Record<string, string>
  limits: Record<string, { label: string; scope: string }>
}

export interface PlanDetails {
  name: string
  description: string | null
  monthly_price: string | null
  annual_price: string | null
  features: string[]
  limits: PlanLimit[]
  entitlements: PlanEntitlements | null
}

export interface Plan extends PlanDetails {
  id: number
  is_active: boolean
}

export type PlanOption = Pick<Plan, 'id' | 'name'>

export interface PlanFilters {
  search: string
  status: 'all' | 'active' | 'inactive'
  page: number
}

export interface PlanList {
  data: Plan[]
  catalog: PlanCatalog
  pagination: { page: number; pages: number; total: number; from: number | null; to: number | null }
}

export type PlanDialogMode =
  | { kind: 'create' }
  | { kind: 'edit' | 'status'; plan: Plan }
