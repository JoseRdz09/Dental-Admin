import { queryOptions } from '@tanstack/react-query'
import { listSubscriptions } from '../services/subscriptionsApi'
import type { SubscriptionFilters } from '../types/subscription'

export const subscriptionLists = ['subscriptions', 'list'] as const

export function subscriptionsQuery(filters: SubscriptionFilters) {
  return queryOptions({
    queryKey: [...subscriptionLists, filters],
    queryFn: ({ signal }) => listSubscriptions(filters, signal),
  })
}
