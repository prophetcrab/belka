import type { GovernmentItem } from '../data/navigation'
import type { StarRegion } from '../types/map'
import DetailFrame, { type PanelProps } from './detail/DetailFrame'
import AdministrativeMap from './administration/AdministrativeMap'
import EmpireTerritory from './administration/EmpireTerritory'
import GalaxyProfile from './administration/GalaxyProfile'
import './government.css'

function GovernmentContent({ item, regions }: { item: GovernmentItem; regions: StarRegion[] }) {
  switch (item.id) {
    case 'gov_overview':
      return <EmpireTerritory regions={regions} />
    case 'gov_bulletins':
      return <p className="detail-message">暂无政令公报</p>
    case 'gov_structure':
      return (
        <>
          <div className="detail-heading"><h3>机构关系</h3></div>
          <p className="detail-description">政务院与元老院、元帅院、帝国航务院等机构平级。</p>
          <div className="detail-heading"><h3>院内机构</h3></div>
          <p className="detail-description">暂无院内机构资料</p>
        </>
      )
  }
}

export default function GovernmentPanel({ item, regions, anchor, onClose, onBack }: PanelProps & {
  item: GovernmentItem
  regions: StarRegion[]
  onBack?: () => void
}) {
  if (item.id === 'gov_divisions') {
    return <AdministrativeMap anchor={anchor} onClose={onClose} regions={regions} />
  }
  return (
    <DetailFrame anchor={anchor} title={onBack ? '天文档案' : item.label} onClose={onClose} onEscape={onBack}
      headerActions={onBack && <button autoFocus className="detail-back" onClick={onBack}>← 返回帝国概览</button>}>
      <section className="detail-section">
        <div className="detail-scroll government-content" hidden={!!onBack}>
          <GovernmentContent item={item} regions={regions} />
        </div>
        {onBack && <GalaxyProfile regions={regions} />}
      </section>
    </DetailFrame>
  )
}
