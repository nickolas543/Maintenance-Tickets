import { useCallback, useState } from 'react'

export interface Toast {
  id: number
  kind: 'success' | 'error'
  message: string
}

export type Notify = (kind: Toast['kind'], message: string) => void

const VISIBLE_MS = 6000
let nextId = 1

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback<Notify>((kind, message) => {
    const id = nextId++
    setToasts((current) => [...current, { id, kind, message }])
    setTimeout(() => dismiss(id), VISIBLE_MS)
  }, [dismiss])

  return { toasts, notify, dismiss }
}
