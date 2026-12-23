import type { Plan } from '../../plans/types/plan'

export type SubscriptionStatus = 'scheduled' | 'active' | 'expired' | 'cancelled'

export interface Subscription {
  id: number
  organization: { id: number; name: string }
  plan: Pick<Plan, 'id' | 'name' | 'is_active'> | null
  starts_on: string
  ends_on: string
  status: SubscriptionStatus
  renewed_from_id: number | null
  cancelled_at: string | null
  cancellation_reason: string | null
  renewal_starts_on: string | null
}

export interface SubscriptionFilters {
  search: string
  status: SubscriptionStatus | 'all'
  kind?: 'renewal'
  page: number
}

export interface SubscriptionList {
  data: Subscription[]
  today: string
  pagination: { page: number; pages: number; total: number; from: number | null; to: number | null }
}

export type SubscriptionDialogMode =
  | { kind: 'create'; today: string }
  | { kind: 'renew'; subscription: Subscription; startsOn: string }
  | { kind: 'assignPlan' | 'cancel'; subscription: Subscription }
