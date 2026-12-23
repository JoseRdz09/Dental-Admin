import { adminMutation, adminRequest } from '../../../../lib/adminApi'
import type { Plan, PlanDetails, PlanFilters, PlanList, PlanOption } from '../types/plan'

export function listPlanOptions(signal: AbortSignal) {
  return adminRequest<{ data: PlanOption[] }>('plans/options', { signal })
}

export function listPlans({ search, status, page }: PlanFilters, signal: AbortSignal) {
  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)
  if (status !== 'all') params.set('status', status)
  return adminRequest<PlanList>(`plans?${params}`, { signal })
}

export function savePlan(details: PlanDetails, id?: number) {
  return id === undefined
    ? adminMutation<{ data: Plan }>('plans', 'POST', details)
    : adminMutation<{ data: Plan }>(`plans/${id}`, 'PUT', details)
}

export function setPlanStatus(id: number, active: boolean) {
  return adminMutation<{ data: Plan }>(`plans/${id}/status`, 'PATCH', { is_active: active })
}
