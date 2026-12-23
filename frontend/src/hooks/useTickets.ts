import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client'
import { listTickets } from '../api/tickets'
import type { Ticket, TicketFilter } from '../types'

/** Loads the tickets for a filter, and again whenever the window regains focus. */
export function useTickets(filter: TicketFilter) {
  const [tickets, setTickets] = useState<Ticket[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latestRequest = useRef(0)

  const reload = useCallback(async () => {
    // Only the newest request may update the board, so slow responses cannot overwrite it.
    const current = ++latestRequest.current
    try {
      const result = await listTickets(filter)
      if (current !== latestRequest.current) return
      setTickets(result)
      setError(null)
    } catch (cause) {
      if (current === latestRequest.current) setError(errorMessage(cause))
    }
  }, [filter])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- state changes only after the request ends
    void reload()
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  }, [reload])

  return { tickets, error, reload }
}
