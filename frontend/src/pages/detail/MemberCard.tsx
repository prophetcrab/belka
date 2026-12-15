import { assetUrl, avatarPath } from '../../assets/urls'
import { useState } from 'react'
import type { StarRangerMember } from '../../data/starRanger'

export function MemberCard({ member, onClick }: { member: StarRangerMember; onClick: () => void }) {
  const avatar = avatarPath(member.id)
  const [unavailable, setUnavailable] = useState(false)
  return (
    <button className="member-card" onClick={onClick} aria-label={member.name}>
      {avatar && !unavailable ? (
        <img src={assetUrl(avatar)} alt="" onError={() => setUnavailable(true)} />
      ) : (
        <span className="member-initial" aria-hidden="true">{member.name[0]}</span>
      )}
      <span className="member-caption">
        {member.role && <small>{member.role}</small>}
        <span>{member.name}</span>
      </span>
    </button>
  )
}

export function EmptySlot() {
  return <div className="member-vacancy" aria-hidden="true"><span>?</span></div>
}
