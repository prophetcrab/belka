import { useEffect, useState } from 'react'

type Result<T> = { data: T | null; error: Error | null }
type Loader<T, K> = (signal: AbortSignal, key: K) => Promise<T>

/** 传入稳定的 API 函数。key 为 null 时暂停，切换目标时取消旧请求。 */
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>): Result<T>
export function useResource<T>(load: Loader<T, string>, key: string | null): Result<T>
export function useResource<T, K extends string | undefined>(load: Loader<T, K>, key?: K | null): Result<T> {
  const [result, setResult] = useState<Result<T> & { load: typeof load; key?: K }>()
  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    const { signal } = controller
    load(signal, key as K).then(data => {
      if (!signal.aborted) setResult({ load, key, data, error: null })
    }).catch(error => {
      if (!signal.aborted) setResult({ load, key, data: null, error })
    })
    return () => controller.abort()
  }, [load, key])
  return result?.load === load && result.key === key ? result : { data: null, error: null }
}
