import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { errorMessage } from '../api/client'
import { addComment, assignTicket, transitionTicket } from '../api/tickets'
import { useTicketDetail } from '../hooks/useTicketDetail'
import type { Notify } from '../hooks/useToasts'
import { formatDateTime } from '../lib/dates'
import { STATUS_LABELS } from '../lib/labels'
import type { Operator, Ticket } from '../types'
import { HistoryList } from './HistoryList'
import { StatusChip } from './StatusChip'

interface Props {
  ticketId: number
  operators: Operator[]
  currentOperator: Operator | null
  notify: Notify
  onStatusChanged: (ticket: Ticket) => void
  onChanged: () => void
  onClose: () => void
  children: ReactNode
}

export function TicketDrawer(props: Props) {
  const { ticketId, operators, currentOperator, notify, onStatusChanged, onChanged, onClose, children } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const { detail, error, reload } = useTicketDetail(ticketId)
  const [diagnosis, setDiagnosis] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  /** Runs one change, then refreshes the ticket and the board even if it was rejected. */
  async function run(action: (actorName: string) => Promise<void>) {
    if (!currentOperator) {
      setActionError('Elige un operador en la parte superior antes de hacer cambios.')
      return
    }
    setBusy(true)
    setActionError(null)
    try {
      await action(currentOperator.fullName)
    } catch (cause) {
      setActionError(errorMessage(cause))
    }
    await reload()
    onChanged()
    setBusy(false)
  }

  const start = () => run(async (actor) => {
    onStatusChanged(await transitionTicket(ticketId, 'IN_PROGRESS', actor))
  })

  function resolve(event: FormEvent) {
    event.preventDefault()
    void run(async (actor) => {
      onStatusChanged(await transitionTicket(ticketId, 'RESOLVED', actor, diagnosis))
    })
  }

  function submitComment(event: FormEvent) {
    event.preventDefault()
    if (comment.trim() === '') return
    void run(async (actor) => {
      await addComment(ticketId, comment, actor)
      setComment('')
    })
  }

  const assign = (operatorId: number) => run(async (actor) => {
    const ticket = await assignTicket(ticketId, operatorId, actor)
    notify('success', `Ticket #${ticket.id} asignado a ${ticket.assignedOperator?.fullName}.`)
  })

  const ticket = detail?.ticket

  return (
    <dialog
      ref={dialog}
      className="drawer"
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close()
      }}
    >
      <div className="drawer-content">
        <div className="drawer-top">
          <span className="ticket-number">#{ticketId}</span>
          {ticket && <StatusChip status={ticket.status} />}
          <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {error && <p className="alert" role="alert">{error}</p>}
        {!ticket && !error && <div className="skeleton" />}

        {ticket && (
          <>
            <h2 id="drawer-title">{ticket.title}</h2>
            <p className="prose">{ticket.description}</p>

            <dl className="facts">
              <div><dt>Equipo / activo</dt><dd>{ticket.assetCode}</dd></div>
              <div><dt>Creado</dt><dd>{formatDateTime(ticket.createdAt)}</dd></div>
              {ticket.resolvedAt && <div><dt>Resuelto</dt><dd>{formatDateTime(ticket.resolvedAt)}</dd></div>}
            </dl>

            <div className="field">
              <label htmlFor="assignee">Operador asignado</label>
              <select
                id="assignee"
                value={ticket.assignedOperator?.id ?? ''}
                disabled={busy || ticket.status === 'RESOLVED'}
                onChange={(event) => void assign(Number(event.target.value))}
              >
                <option value="" disabled>Sin asignar</option>
                {operators.map((operator) => (
                  <option key={operator.id} value={operator.id}>{operator.fullName}</option>
                ))}
              </select>
            </div>

            {actionError && <p className="alert" role="alert">{actionError}</p>}

            {ticket.status === 'PENDING' && (
              <button type="button" className="button primary" disabled={busy} onClick={() => void start()}>
                Empezar atención
              </button>
            )}
            {ticket.status === 'IN_PROGRESS' && (
              <form className="stack" onSubmit={resolve}>
                <div className="field">
                  <label htmlFor="diagnosis">Diagnóstico</label>
                  <textarea
                    id="diagnosis"
                    rows={3}
                    maxLength={1000}
                    value={diagnosis}
                    placeholder="Qué falló y cómo se solucionó"
                    onChange={(event) => setDiagnosis(event.target.value)}
                  />
                </div>
                <button className="button primary" disabled={busy}>Marcar como {STATUS_LABELS.RESOLVED}</button>
              </form>
            )}
            {ticket.diagnosis && (
              <div className="diagnosis">
                <h3>Diagnóstico</h3>
                <p className="prose">{ticket.diagnosis}</p>
              </div>
            )}

            <h3>Historial</h3>
            <HistoryList events={detail.history} />

            <form className="stack" onSubmit={submitComment}>
              <div className="field">
                <label htmlFor="comment">Agregar comentario</label>
                <textarea
                  id="comment"
                  rows={2}
                  maxLength={1000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
              </div>
              <button className="button secondary" disabled={busy || comment.trim() === ''}>Comentar</button>
            </form>
          </>
        )}
      </div>
      {children}
    </dialog>
  )
}
