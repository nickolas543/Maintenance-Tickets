import type { Toast } from '../hooks/useToasts'

interface Props {
  toasts: Toast[]
  onDismiss: (id: number) => void
}

export function ToastList({ toasts, onDismiss }: Props) {
  return (
    <div className="toasts" role="status">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast" data-kind={toast.kind}>
          <p>{toast.message}</p>
          <button type="button" onClick={() => onDismiss(toast.id)}>Cerrar</button>
        </div>
      ))}
    </div>
  )
}
