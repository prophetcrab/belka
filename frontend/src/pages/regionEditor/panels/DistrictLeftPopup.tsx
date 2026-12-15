import type { RegionEditor } from '../useRegionEditor'
import { districtCount } from '../../../data/districts'
import type { Nation } from '../../../types/map'

function DistrictLeftPopup({
  nations, distNationId, distRegionList, distRegionId, setDistNationId,
  setDistRegionId, setSelectedDistIdx,
}: RegionEditor['districtFilter']) {
  return (
    <div className="ed-stack">
      {/* 选择国家 */}
      <div className="ed-perspective">
        <div className="ed-district-filter">
          <div className="ed-filter-label">选择国家</div>
          <div className="ed-nation-options">
            {nations.map((n: Nation) => {
              const sel = n.nation_id === distNationId
              return <div key={n.nation_id} onClick={() => { setDistNationId(n.nation_id); setDistRegionId(''); setSelectedDistIdx(null) }} className="ed-option" data-selected={sel}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 选择星区 */}
      <div className="ed-perspective">
        <div className="ed-district-filter">
          <div className="ed-filter-label">选择星区</div>
          <div className="ed-region-options">
            {distRegionList.map(r => {
              const sel = r.region_id === distRegionId
              const count = districtCount(r.region_id)
              return <div key={r.region_id} onClick={() => { setDistRegionId(r.region_id); setSelectedDistIdx(null) }}
                className="ed-region-option" data-selected={sel}>
                <span>{r.name}</span>
                {count > 0 && <span className="ed-district-count" data-selected={sel}>{count} 航区</span>}
              </div>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DistrictLeftPopup
