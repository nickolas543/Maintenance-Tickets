import type { Operator } from '../types'

interface Props {
  operators: Operator[]
  currentOperator: Operator | null
  onChange: (operatorId: number) => void
}

const initials = (name: string) =>
  name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase()

/** The operator selector replaces a login: it only identifies who appears in the history. */
export function Header({ operators, currentOperator, onChange }: Props) {
  return (
    <header className="header">
      <Wordmark />
      <h1>Mantenimiento · Tickets</h1>
      <label className="current-operator">
        <span>Operador</span>
        <select
          value={currentOperator?.id ?? ''}
          disabled={operators.length === 0}
          onChange={(event) => onChange(Number(event.target.value))}
        >
          {operators.length === 0 && <option value="">Sin operadores</option>}
          {operators.map((operator) => (
            <option key={operator.id} value={operator.id}>{operator.fullName}</option>
          ))}
        </select>
        <span className="avatar" aria-hidden="true">{initials(currentOperator?.fullName ?? 'OP')}</span>
      </label>
    </header>
  )
}

function Wordmark() {
  return (
    <span className="wordmark" role="img" aria-label="Fractal">
      FR<Triangle />CT<Triangle />L
    </span>
  )
}

function Triangle() {
  return (
    <svg viewBox="0 0 20 18" aria-hidden="true">
      <path d="M10 2.5 18 16H2Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}
