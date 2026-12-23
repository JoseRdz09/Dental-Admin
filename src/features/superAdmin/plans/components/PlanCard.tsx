import type { Plan, PlanCatalog } from '../types/plan'

const prices = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', currencyDisplay: 'code' })
const quantities = new Intl.NumberFormat('es-MX')

export function PlanCard({ plan, catalog, onEdit, onChangeStatus }: { plan: Plan; catalog: PlanCatalog; onEdit: () => void; onChangeStatus: () => void }) {
  return (
    <article className="plan-card" aria-labelledby={`plan-${plan.id}-title`}>
      <header className="plan-card__header">
        <h2 id={`plan-${plan.id}-title`}>{plan.name}</h2>
        <span className={`plan-status${plan.is_active ? ' plan-status--active' : ''}`}>{plan.is_active ? 'Activo' : 'Inactivo'}</span>
      </header>
      {plan.description && <p className="plan-muted">{plan.description}</p>}
      <section className="plan-card__section" aria-label="Precios">
        <dl className="plan-prices">
          <div>
            <dt>Mensual</dt>
            <dd>{plan.monthly_price === null ? 'No disponible' : prices.format(Number(plan.monthly_price))}</dd>
          </div>
          <div>
            <dt>Anual</dt>
            <dd>{plan.annual_price === null ? 'No disponible' : prices.format(Number(plan.annual_price))}</dd>
          </div>
        </dl>
      </section>
      <section className="plan-card__section">
        <h3>Módulos del plan</h3>
        <dl className="plan-limits">
          {Object.entries(catalog.modules).map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{plan.entitlements?.modules[key] === false ? 'Desactivado' : 'Activo'}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="plan-card__section">
        <h3>Límites de uso</h3>
        <dl className="plan-limits">
          {Object.entries(catalog.limits).map(([key, { label, scope }]) => {
            const value = plan.entitlements?.limits[key]
            return (
              <div key={key}>
                <dt>{label}<small className="plan-muted">{scope}</small></dt>
                <dd>{value == null ? 'Ilimitado' : quantities.format(value)}</dd>
              </div>
            )
          })}
        </dl>
      </section>
      {plan.features.length > 0 && <section className="plan-card__section">
        <h3>Descripción de funcionalidades</h3>
        <ul className="plan-features">{plan.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
      </section>}
      {plan.limits.length > 0 && <section className="plan-card__section">
        <h3>Límites descriptivos</h3>
          <dl className="plan-limits">
            {plan.limits.map(({ label, value }) => (
              <div key={label}><dt>{label}</dt><dd>{value === null ? 'Ilimitado' : quantities.format(value)}</dd></div>
            ))}
          </dl>
      </section>}
      <footer className="plan-card__actions">
        <button type="button" className="plan-button" onClick={onChangeStatus} aria-label={`${plan.is_active ? 'Desactivar' : 'Activar'} ${plan.name}`}>
          {plan.is_active ? 'Desactivar' : 'Activar'}
        </button>
        <button type="button" className="plan-button" onClick={onEdit} aria-label={`Editar ${plan.name}`}>Editar plan</button>
      </footer>
    </article>
  )
}
