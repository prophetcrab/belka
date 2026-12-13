import { useEffect, useState } from 'react'
import type { CharacterDetail } from '../../data/characters'
import CharacterDetailView from '../CharacterDetailView'

export default function CharacterDetailPanel({ memberId }: { memberId: string }) {
  const [detail, setDetail] = useState<CharacterDetail | null>(null)
  const [message, setMessage] = useState('加载中…')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      setDetail(null)
      setMessage('加载中…')
      try {
        const response = await fetch(`/api/characters/${memberId}`, { signal })
        const result = await response.json()
        if (signal.aborted) return
        if (response.ok && result.code === 200 && result.data) setDetail(result.data)
        else if (response.status === 404 || result.code === 404) setMessage('暂无角色资料')
        else setMessage('角色资料加载失败')
      } catch {
        if (!signal.aborted) setMessage('角色资料加载失败')
      }
    }
    load()
    return () => controller.abort()
  }, [memberId])

  return detail
    ? <CharacterDetailView data={detail} />
    : <p role="status" className="detail-message">{message}</p>
}
