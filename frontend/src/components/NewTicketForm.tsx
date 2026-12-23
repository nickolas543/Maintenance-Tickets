import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { createTicket } from '../api/tickets'
import type { Ticket } from '../types'

const EMPTY = { title: '', assetCode: '', description: '', actorName: '' }

export function NewTicketForm({ onCreated }: { onCreated: (ticket: Ticket) => void }) {
  const [values, setValues] = useState(EMPTY)
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const field = (name: keyof typeof EMPTY) => {
    const missing = showErrors && values[name].trim() === ''
    return {
      id: name,
      name,
      value: values[name],
      'aria-invalid': missing,
      'aria-describedby': missing ? `${name}-error` : undefined,
      onChange: (event: { target: { value: string } }) =>
        setValues((current) => ({ ...current, [name]: event.target.value })),
    }
  }

  const error = (name: keyof typeof EMPTY, message: string) =>
    showErrors && values[name].trim() === '' && (
      <p className="field-error" id={`${name}-error`}>{message}</p>
    )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setServerError(null)

    const firstMissing = (Object.keys(EMPTY) as (keyof typeof EMPTY)[])
      .find((name) => values[name].trim() === '')
    if (firstMissing) {
      setShowErrors(true)
      document.getElementById(firstMissing)?.focus()
      return
    }

    setSaving(true)
    try {
      const ticket = await createTicket(values)
      setValues({ ...EMPTY, actorName: values.actorName })
      setShowErrors(false)
      onCreated(ticket)
    } catch (cause) {
      setServerError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="panel new-ticket" onSubmit={submit} noValidate>
      <h2>Nuevo ticket</h2>

      <div className="field">
        <label htmlFor="title">Título</label>
        <input {...field('title')} maxLength={120} placeholder="Cajero fuera de servicio" />
        {error('title', 'Escribe un título.')}
      </div>

      <div className="field">
        <label htmlFor="assetCode">Equipo / activo</label>
        <input {...field('assetCode')} maxLength={30} placeholder="ATM-0451" autoCapitalize="characters" />
        {error('assetCode', 'Indica el equipo o la sede.')}
      </div>

      <div className="field">
        <label htmlFor="description">Descripción</label>
        <textarea {...field('description')} maxLength={1000} rows={4} placeholder="Pantalla sin respuesta…" />
        {error('description', 'Describe qué está pasando.')}
      </div>

      <div className="field">
        <label htmlFor="actorName">Reportado por</label>
        <input {...field('actorName')} maxLength={80} autoComplete="name" placeholder="Tu nombre" />
        {error('actorName', 'Escribe tu nombre.')}
      </div>

      {serverError && <p className="field-error" role="alert">{serverError}</p>}
      <button className="button primary" disabled={saving}>{saving ? 'Creando…' : 'Crear ticket'}</button>
    </form>
  )
}
