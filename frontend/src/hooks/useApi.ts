import { useState, useCallback } from 'react'
import type { ApiResponse } from '../types'

const BASE = '/api'

export function useApi<T>() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const get = useCallback(async (path: string): Promise<T | null> => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${BASE}${path}`)
      const json: ApiResponse<T> = await res.json()
      if (json.code === 200) {
        return json.data
      }
      setError(json.message)
      return null
    } catch {
      setError('网络请求失败')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { loading, error, get }
}
