import type { TicketStatus } from '../types'

export const STATUS_LABELS: Record<TicketStatus, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En Proceso',
  RESOLVED: 'Resuelto',
}
