export const STATUSES = ['PENDING', 'IN_PROGRESS', 'RESOLVED'] as const

export type TicketStatus = (typeof STATUSES)[number]

export interface Operator {
  id: number
  fullName: string
}

export interface Ticket {
  id: number
  title: string
  assetCode: string
  description: string
  status: TicketStatus
  diagnosis: string | null
  assignedOperator: Operator | null
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
}

export interface TicketHistoryEvent {
  id: number
  eventType: 'CREATED' | 'STATUS_CHANGED' | 'COMMENTED' | 'ASSIGNED'
  fromStatus: TicketStatus | null
  toStatus: TicketStatus | null
  comment: string | null
  actorName: string
  createdAt: string
}

export interface NewTicket {
  title: string
  assetCode: string
  description: string
  actorName: string
}

/** Dates are local calendar days (YYYY-MM-DD), as entered in the date inputs. */
export interface TicketFilter {
  status: TicketStatus | ''
  from: string
  to: string
}
