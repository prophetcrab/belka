import type { RegionEditor } from '../useRegionEditor'
function RouteLeftPopup({
  nations, routeNationId, routeRegionList, routeRegionId, setRouteNationId,
  setRouteRegionId, setSelectedRouteIdx,
}: RegionEditor['routeFilter']) {
  return (
    <div className="ed-stack">
      <div className="ed-perspective">
        <div className="ed-route-filter">
          <div className="ed-route-filter-label">选择国家</div>
          <div className="ed-nation-options">
            {nations.map(n => {
              const sel = n.nation_id === routeNationId
              return <div key={n.nation_id} onClick={() => { setRouteNationId(n.nation_id); setRouteRegionId(''); setSelectedRouteIdx(null) }} className="ed-option" data-selected={sel}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      <div className="ed-perspective">
        <div className="ed-route-filter">
          <div className="ed-route-filter-label">选择星区</div>
          <div className="ed-route-options">
            {routeRegionList.map(r => {
              const sel = r.region_id === routeRegionId
              return <div key={r.region_id} onClick={() => { setRouteRegionId(r.region_id); setSelectedRouteIdx(null) }} className="ed-option" data-selected={sel}>{r.name}</div>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default RouteLeftPopup
