import { useState, type DragEvent } from 'react'
import { formatShortDate } from '../lib/dates'
import { STATUS_LABELS } from '../lib/labels'
import type { Ticket, TicketStatus } from '../types'
import { StatusChip } from './StatusChip'

const EMPTY_MESSAGES: Record<TicketStatus, string> = {
  PENDING: 'Los tickets nuevos aparecen aquí.',
  IN_PROGRESS: 'Arrastra aquí un ticket pendiente para empezar a atenderlo.',
  RESOLVED: 'Aquí quedan los tickets resueltos, con su diagnóstico.',
}

interface Props {
  tickets: Ticket[] | null
  statuses: readonly TicketStatus[]
  filtered: boolean
  onOpen: (id: number) => void
  onMove: (ticket: Ticket, status: TicketStatus) => void
}

export function Board({ tickets, statuses, filtered, onOpen, onMove }: Props) {
  const [dragged, setDragged] = useState<Ticket | null>(null)

  return (
    <div className="board" aria-busy={tickets === null}>
      {statuses.map((status) => (
        <Column
          key={status}
          status={status}
          tickets={tickets?.filter((ticket) => ticket.status === status) ?? null}
          emptyMessage={filtered ? 'Ningún ticket coincide con los filtros.' : EMPTY_MESSAGES[status]}
          onOpen={onOpen}
          onDragStart={setDragged}
          onDrop={() => {
            if (dragged && dragged.status !== status) onMove(dragged, status)
            setDragged(null)
          }}
        />
      ))}
    </div>
  )
}

interface ColumnProps {
  status: TicketStatus
  tickets: Ticket[] | null
  emptyMessage: string
  onOpen: (id: number) => void
  onDragStart: (ticket: Ticket | null) => void
  onDrop: () => void
}

function Column({ status, tickets, emptyMessage, onOpen, onDragStart, onDrop }: ColumnProps) {
  const [over, setOver] = useState(false)

  return (
    <section
      className="column"
      data-over={over}
      aria-label={STATUS_LABELS[status]}
      // Both events must be cancelled for the column to accept a drop, even after a quick move.
      onDragEnter={(event) => event.preventDefault()}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        onDrop()
      }}
    >
      <h2>
        <StatusChip status={status} />
        <span className="count">{tickets?.length ?? ''}</span>
      </h2>

      {tickets === null && <div className="skeleton" />}
      {tickets?.length === 0 && <p className="empty">{emptyMessage}</p>}
      <ul>
        {tickets?.map((ticket) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            onOpen={() => onOpen(ticket.id)}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', String(ticket.id))
              onDragStart(ticket)
            }}
            onDragEnd={() => onDragStart(null)}
          />
        ))}
      </ul>
    </section>
  )
}

interface CardProps {
  ticket: Ticket
  onOpen: () => void
  onDragStart: (event: DragEvent) => void
  onDragEnd: () => void
}

function TicketCard({ ticket, onOpen, onDragStart, onDragEnd }: CardProps) {
  return (
    // The whole card is clickable for the mouse; the title button serves the keyboard.
    <li className="card" draggable onClick={onOpen} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <p className="card-meta">
        <span>#{ticket.id}</span>
        <time dateTime={ticket.createdAt}>{formatShortDate(ticket.createdAt)}</time>
      </p>
      <button type="button" className="card-title">{ticket.title}</button>
      <p className="card-footer">
        <span className="chip" data-status={ticket.status}>{ticket.assetCode}</span>
        <span>{ticket.assignedOperator?.fullName ?? 'Sin asignar'}</span>
      </p>
    </li>
  )
}
