import { avatarPath } from '../../assets/urls'
import { getCharacter } from '../../api/content'
import { ApiError } from '../../api/client'
import { useResource } from '../../hooks/useResource'
import type { StarRangerMember } from '../../data/starRanger'
import ImperialDossier, { DossierMasthead } from './ImperialDossier'

export default function CharacterDetailPanel({ member, unit, onBack }: {
  member: StarRangerMember
  unit: string
  onBack: () => void
}) {
  const { data: detail, error } = useResource(getCharacter, member.id)
  const message = !error ? '加载中…'
    : error instanceof ApiError && error.code === 404 ? '暂无角色资料' : '角色资料加载失败'

  return (
    <>
      <div className="detail-heading">
        <button className="detail-back" onClick={onBack}>◂ 返回</button>
        <DossierMasthead unit={unit} />
      </div>
      <div className="detail-scroll">
        {!detail ? <p role="status" className="detail-message">{message}</p>
          : <ImperialDossier data={detail} avatar={avatarPath(member.id)} unit={unit} />}
      </div>
    </>
  )
}
