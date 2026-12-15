import { districtCount } from '../data/districts'
import type { GovernmentItem } from '../data/navigation'
import type { StarRegion } from '../types/map'
import DetailFrame, { type PanelProps } from './detail/DetailFrame'
import AdministrativeMap from './administration/AdministrativeMap'
import './government.css'

function GovernmentContent({ item, regions }: { item: GovernmentItem; regions: StarRegion[] }) {
  const districts = regions.reduce((sum, region) => sum + districtCount(region.id), 0)
  const total = districts.toLocaleString('zh-CN')

  switch (item.id) {
    case 'gov_overview':
      return (
        <>
          <div className="detail-heading"><h3>贝尔卡帝国</h3></div>
          <p className="detail-description">
            贝尔卡帝国的版图覆盖母星系约六成的盘面。王庭星区的贝尔卡行星是帝国的政治、军事与文化中心。
          </p>
          <dl className="government-stats">
            <div><dt>母星系</dt><dd>M34</dd></div>
            <div><dt>星区</dt><dd>{regions.length}</dd></div>
            <div><dt>航区</dt><dd>{total}</dd></div>
          </dl>
        </>
      )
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

export default function GovernmentPanel({ item, regions, anchor, onClose }: PanelProps & {
  item: GovernmentItem
  regions: StarRegion[]
}) {
  if (item.id === 'gov_divisions') {
    return <AdministrativeMap anchor={anchor} onClose={onClose} regions={regions} />
  }
  return (
    <DetailFrame anchor={anchor} title={item.label} onClose={onClose}>
      <section className="detail-section">
        <div className="detail-scroll government-content">
          <GovernmentContent item={item} regions={regions} />
        </div>
      </section>
    </DetailFrame>
  )
}
