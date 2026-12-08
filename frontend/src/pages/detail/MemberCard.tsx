import { useState } from 'react'
import type { StarRangerMember } from '../../data/starRanger'

/** 成员头像卡片（带 hover 动效） */
function MemberCard({ member, onClick }: { member: StarRangerMember; onClick: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      style={{
        aspectRatio: '1', borderRadius: 10, cursor: 'pointer',
        background: 'transparent',
        border: hovered
          ? '1px solid rgba(6,182,212,0.55)'
          : '1px solid rgba(6,182,212,0.18)',
        boxShadow: hovered
          ? '0 0 20px -4px rgba(6,182,212,0.35), 0 0 40px -8px rgba(6,182,212,0.15)'
          : 'none',
        transform: hovered ? 'translateY(-4px) scale(1.06)' : 'none',
        transition: 'all 0.35s ease',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', position: 'relative',
      }}
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {member.avatar ? (
          <img src={member.avatar} alt={member.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.72 }} />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, rgba(6,182,212,0.03) 50%, rgba(6,182,212,0.08) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{
              fontSize: 40, color: 'rgba(6, 182, 212, 0.55)', fontWeight: 300,
            }}>{member.name[0]}</span>
          </div>
        )}
        {/* 边缘渐变蒙版 */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '35%',
          background: 'linear-gradient(to bottom, rgba(4,14,22,0.55), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '38%',
          background: 'linear-gradient(to top, rgba(4,14,22,0.6), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '14%',
          background: 'linear-gradient(to right, rgba(4,14,22,0.4), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '14%',
          background: 'linear-gradient(to left, rgba(4,14,22,0.4), transparent)', pointerEvents: 'none' }} />
        {/* 底部信息条 */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '10px 8px 8px',
          background: 'linear-gradient(to top, rgba(2,10,16,0.72) 0%, rgba(2,10,16,0.35) 60%, transparent 100%)',
          display: 'flex', justifyContent: 'flex-end',
        }}>
          <span style={{
            fontSize: 13, fontWeight: 500, letterSpacing: '0.04em',
            color: hovered ? 'rgba(220,242,255,0.95)' : 'rgba(200,230,255,0.85)',
            textShadow: hovered
              ? '0 0 14px rgba(6,182,212,0.5), 0 0 6px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.8)'
              : '0 0 10px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.8)',
            transition: 'all 0.35s ease',
          }}>
            {member.name}
          </span>
        </div>
      </div>
    </div>
  )
}

/** 空占位卡片 */
function EmptySlot() {
  return (
    <div style={{
      aspectRatio: '1', borderRadius: 10,
      background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.12)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(6,182,212,0.1)',
        border: '1px solid rgba(6,182,212,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20, color: 'rgba(6, 182, 212, 0.66)' }}>?</div>
    </div>
  )
}

export { MemberCard, EmptySlot }
