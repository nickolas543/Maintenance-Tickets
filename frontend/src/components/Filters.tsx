import { STATUS_LABELS } from '../lib/labels'
import { STATUSES, type TicketFilter } from '../types'

interface Props {
  filter: TicketFilter
  active: boolean
  onChange: (changes: Partial<TicketFilter>) => void
  onClear: () => void
}

export function Filters({ filter, active, onChange, onClear }: Props) {
  return (
    <div className="filters" role="group" aria-label="Filtros">
      <label>
        Estado
        <select
          value={filter.status}
          onChange={(event) => onChange({ status: event.target.value as TicketFilter['status'] })}
        >
          <option value="">Todos</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>{STATUS_LABELS[status]}</option>
          ))}
        </select>
      </label>
      <label>
        Creado desde
        <input
          type="date"
          value={filter.from}
          max={filter.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
        />
      </label>
      <label>
        Hasta
        <input
          type="date"
          value={filter.to}
          min={filter.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
        />
      </label>
      {active && <button type="button" className="button quiet" onClick={onClear}>Quitar filtros</button>}
    </div>
  )
}
