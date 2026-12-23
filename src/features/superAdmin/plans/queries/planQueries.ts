import { queryOptions } from '@tanstack/react-query'
import { listPlanOptions, listPlans } from '../services/plansApi'
import type { PlanFilters } from '../types/plan'

export const planLists = ['plans', 'list'] as const

export const planOptionsQuery = queryOptions({
  queryKey: [...planLists, 'options'],
  queryFn: ({ signal }) => listPlanOptions(signal),
})

export function plansQuery(filters: PlanFilters) {
  return queryOptions({
    queryKey: [...planLists, filters],
    queryFn: ({ signal }) => listPlans(filters, signal),
  })
}
