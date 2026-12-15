import { useEffect, useState } from 'react'
import type { CharacterDetail } from '../../data/characters'
import type { StarRangerMember } from '../../data/starRanger'
import ImperialDossier, { DossierMasthead } from './ImperialDossier'

export default function CharacterDetailPanel({ member, unit, onBack }: {
  member: StarRangerMember
  unit: string
  onBack: () => void
}) {
  const memberId = member.id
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

  return (
    <>
      <div className="detail-heading">
        <button className="detail-back" onClick={onBack}>◂ 返回</button>
        <DossierMasthead unit={unit} />
      </div>
      <div className="detail-scroll">
        {!detail ? <p role="status" className="detail-message">{message}</p>
          : <ImperialDossier data={detail} avatar={member.avatar} unit={unit} />}
      </div>
    </>
  )
}
