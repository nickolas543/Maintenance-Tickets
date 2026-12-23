import { formatDateTime } from '../lib/dates'
import { STATUS_LABELS } from '../lib/labels'
import type { TicketHistoryEvent } from '../types'

export function HistoryList({ events }: { events: TicketHistoryEvent[] }) {
  return (
    <ol className="history">
      {events.map((event) => (
        <li key={event.id} data-status={event.toStatus ?? undefined}>
          <p><strong>{describe(event)}</strong></p>
          {event.comment && event.eventType !== 'ASSIGNED' && <p className="prose">{event.comment}</p>}
          <p className="history-meta">
            {event.actorName}, <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
          </p>
        </li>
      ))}
    </ol>
  )
}

function describe(event: TicketHistoryEvent): string {
  switch (event.eventType) {
    case 'CREATED':
      return 'Ticket creado'
    case 'STATUS_CHANGED':
      return `De ${STATUS_LABELS[event.fromStatus!]} a ${STATUS_LABELS[event.toStatus!]}`
    case 'ASSIGNED':
      // The database stores this text in English: "Assigned to <name>".
      return (event.comment ?? '').replace('Assigned to', 'Asignado a')
    case 'COMMENTED':
      return 'Comentario'
  }
}
