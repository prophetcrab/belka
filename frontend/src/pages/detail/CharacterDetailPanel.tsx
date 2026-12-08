import { useEffect, useState } from 'react'
import type { CharacterDetail } from '../../data/characters'
import CharacterDetailView from '../CharacterDetailView'

/** 按 memberId 拉取角色详情；加载中显示占位 */
export default function CharacterDetailPanel({ memberId }: { memberId: string }) {
  const [charDetail, setCharDetail] = useState<CharacterDetail | null>(null)
  useEffect(() => {
    setCharDetail(null)
    fetch(`/api/characters/${memberId}`).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setCharDetail(j.data)
    }).catch(e => console.error('Character API:', e))
  }, [memberId])
  if (!charDetail) return (
    <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>加载中...</div>
  )
  return <CharacterDetailView data={charDetail} />
}
