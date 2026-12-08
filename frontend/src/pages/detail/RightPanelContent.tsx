import { getHeadquarterMembers, getTeamMembers } from '../../data/hunterTeams'
import type { StarRangerMember } from '../../data/starRanger'
import { EmptySlot, MemberCard } from './MemberCard'

const HUNTER_TEAMS = ['帝国意志', '天穹之鹰', '永恒之盾', '天威猎刃', '耀阳之剑', '星辰游侠', '深渊回声', '微光侍者']

/** 右侧面板内容分发：每个左侧选项对应各自的展示内容 */
function rightPanelContent(selectedSub: string, knightId: string, onSelectMember: (m: StarRangerMember) => void) {
  // 游猎骑士队子项 —— 仅显示已填充的成员
  if (HUNTER_TEAMS.includes(selectedSub)) {
    const members = getTeamMembers(selectedSub).filter(Boolean) as StarRangerMember[]
    if (members.length === 0) return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {members.map((m) => (
          <MemberCard key={m.id} member={m} onClick={() => onSelectMember(m)} />
        ))}
      </div>
    )
  }

  // 骑士团本部 —— 4 格（不死勇士除外）
  if (selectedSub === '骑士团本部') {
    if (knightId === 'k_busi') return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    const members = getHeadquarterMembers(knightId, selectedSub)
    const slots = 4
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => {
          const m = members[i]
          return m
            ? <MemberCard key={m.id} member={m} onClick={() => onSelectMember(m)} />
            : <EmptySlot key={`empty-${i}`} />
        })}
      </div>
    )
  }

  // 领主骑士 —— 18 格占位（不死勇士除外）
  if (selectedSub === '领主骑士') {
    if (knightId === 'k_busi') return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    const slots = 18
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => (
          <EmptySlot key={`empty-${i}`} />
        ))}
      </div>
    )
  }

  // 守护骑士 —— 8 格占位
  if (selectedSub === '守护骑士') {
    const slots = 8
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => (
          <EmptySlot key={`empty-${i}`} />
        ))}
      </div>
    )
  }

  // ---- 未配置的选项：置空 ----
  return (
    <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
      暂无数据
    </div>
  )
}

export { rightPanelContent }
