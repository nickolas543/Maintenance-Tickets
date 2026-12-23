import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { getHistory, getTicket } from '../api/tickets'
import type { Ticket, TicketHistoryEvent } from '../types'

interface TicketDetail {
  ticket: Ticket
  history: TicketHistoryEvent[]
}

export function useTicketDetail(id: number) {
  const [detail, setDetail] = useState<TicketDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const [ticket, history] = await Promise.all([getTicket(id), getHistory(id)])
      setDetail({ ticket, history })
      setError(null)
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }, [id])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- state changes only after the request ends
    void reload()
  }, [reload])

  return { detail, error, reload }
}
