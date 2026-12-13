import { getHeadquarterMembers, getTeamMembers } from '../../data/hunterTeams'
import type { KnightData } from '../../data/knights'
import type { StarRangerMember } from '../../data/starRanger'
import { EmptySlot, MemberCard } from './MemberCard'

function KnightOverview({ knight }: { knight: KnightData }) {
  return (
    <div className="knight-overview">
      <p className="detail-description">{knight.description}</p>
      <dl className="knight-facts">
        <div><dt>成立时间</dt><dd>{knight.established}</dd></div>
        {knight.base && <div><dt>驻地</dt><dd>{knight.base}</dd></div>}
        <div><dt>总人数</dt><dd>{knight.total} 人</dd></div>
      </dl>
      <h4>组织编制</h4>
      <dl className="knight-org">
        {knight.org.map(item => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.note && <small>{item.note}</small>}{item.count} {item.label.endsWith('队') ? '队' : '人'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function roster(id: string, section: string): (StarRangerMember | undefined)[] {
  // 编制席位保留空格，小队仅展示已录入的成员。
  switch (section) {
    case '骑士团本部':
      return id === 'k_busi' ? [] : getHeadquarterMembers(id, section)
    case '领主骑士':
      return id === 'k_busi' ? [] : Array(18).fill(undefined)
    case '守护骑士':
      return Array(8).fill(undefined)
    default:
      return getTeamMembers(section).filter(Boolean)
  }
}

export default function RightPanelContent({ knight, selected, onSelectMember }: {
  knight?: KnightData
  selected: string
  onSelectMember: (member: StarRangerMember) => void
}) {
  if (!knight) return <p className="detail-message">暂无数据</p>
  if (selected === '骑士团概述') return <KnightOverview knight={knight} />

  const slots = roster(knight.id, selected)
  if (!slots.length) return <p className="detail-message">暂无成员资料</p>
  return (
    <div className="member-grid">
      {slots.map((member, i) => member
        ? <MemberCard key={member.id} member={member} onClick={() => onSelectMember(member)} />
        : <EmptySlot key={i} />)}
    </div>
  )
}
