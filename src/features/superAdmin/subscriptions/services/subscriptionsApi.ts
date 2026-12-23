import { adminMutation, adminRequest } from '../../../../lib/adminApi'
import type { Subscription, SubscriptionFilters, SubscriptionList } from '../types/subscription'

interface SubscriptionResponse {
  data: Subscription
}

export function listSubscriptions({ search, status, kind, page }: SubscriptionFilters, signal: AbortSignal) {
  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)
  if (status !== 'all') params.set('status', status)
  if (kind) params.set('kind', kind)
  return adminRequest<SubscriptionList>(`subscriptions?${params}`, { signal })
}

export function createSubscription(organizationId: number, planId: number, startsOn: string, endsOn: string) {
  return adminMutation<SubscriptionResponse>('subscriptions', 'POST', {
    organization_id: organizationId,
    plan_id: planId,
    starts_on: startsOn,
    ends_on: endsOn,
  })
}

export function renewSubscription(id: number, planId: number, endsOn: string) {
  return adminMutation<SubscriptionResponse>(`subscriptions/${id}/renew`, 'POST', { plan_id: planId, ends_on: endsOn })
}

export function assignSubscriptionPlan(id: number, planId: number) {
  return adminMutation<SubscriptionResponse>(`subscriptions/${id}/plan`, 'PATCH', { plan_id: planId })
}

export function cancelSubscription(id: number, reason: string) {
  return adminMutation<SubscriptionResponse>(`subscriptions/${id}/cancel`, 'PATCH', { cancellation_reason: reason })
}
