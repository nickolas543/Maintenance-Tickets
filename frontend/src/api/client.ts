const BASE_URL = import.meta.env.VITE_API_URL ?? ''

/** User-facing messages for the error codes returned by the API. */
const MESSAGES: Record<string, string> = {
  TICKET_NOT_FOUND: 'Ese ticket ya no existe. Actualiza el tablero.',
  OPERATOR_NOT_FOUND: 'Ese operador ya no existe. Elige otro.',
  INVALID_TRANSITION:
    'Cambio no permitido. Un ticket pasa de Pendiente a En Proceso, y de ahí a Resuelto.',
  DIAGNOSIS_REQUIRED: 'Escribe el diagnóstico para poder resolver el ticket.',
  TICKET_ALREADY_RESOLVED: 'El ticket ya está resuelto y no se puede reasignar.',
}

export class ApiError extends Error {
  readonly code: string | undefined

  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.')
  }

  if (!response.ok) {
    const problem: { code?: string } | null = await response.json().catch(() => null)
    throw new ApiError(messageFor(response.status, problem?.code), problem?.code)
  }

  return response.status === 204 ? (undefined as T) : response.json()
}

function messageFor(status: number, code?: string): string {
  if (code && MESSAGES[code]) return MESSAGES[code]
  return status < 500
    ? 'Hay datos que no son válidos. Revísalos e inténtalo de nuevo.'
    : 'El servidor no está disponible en este momento. Inténtalo de nuevo en unos minutos.'
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Ocurrió un error inesperado. Recarga la página.'
}
