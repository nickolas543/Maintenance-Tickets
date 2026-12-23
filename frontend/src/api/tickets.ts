import type { NewTicket, Operator, Ticket, TicketFilter, TicketHistoryEvent, TicketStatus } from '../types'
import { endOfDay, startOfDay } from '../lib/dates'
import { request } from './client'

export function listTickets(filter: TicketFilter): Promise<Ticket[]> {
  const query = new URLSearchParams()
  if (filter.status) query.set('status', filter.status)
  if (filter.from) query.set('from', startOfDay(filter.from))
  if (filter.to) query.set('to', endOfDay(filter.to))
  return request('GET', `/tickets?${query}`)
}

export const getTicket = (id: number) => request<Ticket>('GET', `/tickets/${id}`)

export const getHistory = (id: number) => request<TicketHistoryEvent[]>('GET', `/tickets/${id}/history`)

export const listOperators = () => request<Operator[]>('GET', '/operators')

export const createTicket = (ticket: NewTicket) => request<Ticket>('POST', '/tickets', ticket)

export const transitionTicket = (
  id: number,
  newStatus: TicketStatus,
  actorName: string,
  diagnosis?: string,
) => request<Ticket>('POST', `/tickets/${id}/transitions`, { newStatus, actorName, diagnosis })

export const addComment = (id: number, comment: string, actorName: string) =>
  request<void>('POST', `/tickets/${id}/comments`, { comment, actorName })

export const assignTicket = (id: number, operatorId: number, actorName: string) =>
  request<Ticket>('PUT', `/tickets/${id}/assignment`, { operatorId, actorName })
