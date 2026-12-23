import { useState } from 'react'
import { errorMessage } from './api/client'
import { transitionTicket } from './api/tickets'
import { Board } from './components/Board'
import { Filters } from './components/Filters'
import { Header } from './components/Header'
import { NewTicketForm } from './components/NewTicketForm'
import { TicketDrawer } from './components/TicketDrawer'
import { ToastList } from './components/ToastList'
import { useOperators } from './hooks/useOperators'
import { useTickets } from './hooks/useTickets'
import { useToasts } from './hooks/useToasts'
import { STATUS_LABELS } from './lib/labels'
import { STATUSES, type Ticket, type TicketFilter, type TicketStatus } from './types'

const NO_FILTER: TicketFilter = { status: '', from: '', to: '' }

export default function App() {
  const [filter, setFilter] = useState(NO_FILTER)
  const [currentOperatorId, setCurrentOperatorId] = useState<number | null>(null)
  const [openTicketId, setOpenTicketId] = useState<number | null>(null)
  const { operators, error: operatorsError, reload: reloadOperators } = useOperators()
  const { tickets, error: ticketsError, reload } = useTickets(filter)
  const { toasts, notify, dismiss } = useToasts()
  const currentOperator = operators.find(({ id }) => id === currentOperatorId) ?? operators[0] ?? null
  const error = ticketsError ?? operatorsError
  const filtered = Object.values(filter).some(Boolean)

  const announceStatus = (ticket: Ticket) =>
    notify('success', `Notificación simulada: el ticket #${ticket.id} pasó a ${STATUS_LABELS[ticket.status]}.`)

  function retry() {
    void reload()
    void reloadOperators()
  }

  async function moveTicket(ticket: Ticket, status: TicketStatus) {
    // Resolving needs a diagnosis, so open the ticket to ask for it.
    if (ticket.status === 'IN_PROGRESS' && status === 'RESOLVED') {
      setOpenTicketId(ticket.id)
      return
    }
    if (!currentOperator) {
      notify('error', 'Elige un operador antes de mover tickets.')
      return
    }
    try {
      announceStatus(await transitionTicket(ticket.id, status, currentOperator.fullName))
    } catch (cause) {
      notify('error', errorMessage(cause))
    }
    await reload()
  }

  const toastList = <ToastList toasts={toasts} onDismiss={dismiss} />

  return (
    <>
      <Header operators={operators} currentOperator={currentOperator} onChange={setCurrentOperatorId} />
      <main className="layout">
        <NewTicketForm
          onCreated={(ticket) => {
            notify('success', `Ticket #${ticket.id} creado.`)
            void reload()
          }}
        />
        <div className="workspace">
          <Filters
            filter={filter}
            active={filtered}
            onChange={(changes) => setFilter((current) => ({ ...current, ...changes }))}
            onClear={() => setFilter(NO_FILTER)}
          />
          {error && (
            <div className="alert" role="alert">
              <p>{error}</p>
              <button type="button" className="button quiet" onClick={retry}>Reintentar</button>
            </div>
          )}
          {!(ticketsError && tickets === null) && (
            <Board
              tickets={tickets}
              statuses={filter.status ? [filter.status] : STATUSES}
              filtered={filtered}
              onOpen={setOpenTicketId}
              onMove={(ticket, status) => void moveTicket(ticket, status)}
            />
          )}
        </div>
      </main>
      {/* A modal dialog covers the rest of the page, so messages must render inside it. */}
      {openTicketId === null ? toastList : (
        <TicketDrawer
          key={openTicketId}
          ticketId={openTicketId}
          operators={operators}
          currentOperator={currentOperator}
          notify={notify}
          onStatusChanged={announceStatus}
          onChanged={() => void reload()}
          onClose={() => setOpenTicketId(null)}
        >
          {toastList}
        </TicketDrawer>
      )}
    </>
  )
}
