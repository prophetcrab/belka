const base = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export class ApiError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  const response = await fetch(base + path, {
    method, signal,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
  let result
  try {
    result = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    throw new ApiError(response.status, `服务器返回非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok || result?.code !== 200) {
    throw new ApiError(response.ok ? result?.code ?? 500 : response.status, result?.message || '请求失败')
  }
  if (!('data' in result)) throw new ApiError(500, '响应缺少 data 字段')
  return result.data as T
}
