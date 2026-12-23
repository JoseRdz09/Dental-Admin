type MutationMethod = 'POST' | 'PUT' | 'PATCH'
type Method = 'GET' | MutationMethod

interface ErrorBody {
  errors?: Record<string, string[]>
}

export class AdminApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string[]>

  constructor(status: number, fields: Record<string, string[]> = {}) {
    super(`Error HTTP ${status}`)
    this.status = status
    this.fields = fields
  }
}

export class AdminResponseError extends Error {
  constructor() {
    super('La respuesta del servidor tiene un formato inesperado.')
  }
}

const windowId = crypto.randomUUID()

export async function prepareCsrf(signal?: AbortSignal) {
  const response = await fetch('/api/super-admin/csrf-cookie', {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) throw new AdminApiError(response.status)
}

export async function adminRequest<T>(
  path: string,
  { method = 'GET', body, signal }: { method?: Method; body?: object; signal?: AbortSignal } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Window-Id': windowId,
  }

  if (method !== 'GET') {
    const prefix = 'SUPER-ADMIN-XSRF-TOKEN='
    const token = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix))
    if (!token) throw new AdminApiError(419)
    headers['X-XSRF-TOKEN'] = decodeURIComponent(token.slice(prefix.length))
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`/api/super-admin/${path}`, {
    method,
    credentials: 'same-origin',
    headers,
    body: body && JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    const result: ErrorBody | null = await response.json().catch(() => null)
    throw new AdminApiError(response.status, result?.errors)
  }

  try {
    return await response.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new AdminResponseError()
  }
}

export async function adminMutation<T>(path: string, method: MutationMethod, body: object) {
  try {
    return await adminRequest<T>(path, { method, body })
  } catch (error) {
    if (!(error instanceof AdminApiError) || error.status !== 419) throw error
    await prepareCsrf()
    return adminRequest<T>(path, { method, body })
  }
}
