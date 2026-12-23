import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { listOperators } from '../api/tickets'
import type { Operator } from '../types'

export function useOperators() {
  const [operators, setOperators] = useState<Operator[]>([])
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setOperators(await listOperators())
      setError(null)
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- state changes only after the request ends
    void reload()
  }, [reload])

  return { operators, error, reload }
}
