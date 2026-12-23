import { STATUS_LABELS } from '../lib/labels'
import type { TicketStatus } from '../types'

export function StatusChip({ status }: { status: TicketStatus }) {
  return <span className="chip" data-status={status}>{STATUS_LABELS[status]}</span>
}
