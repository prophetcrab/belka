import type { RegionEditor } from '../useRegionEditor'
import type { SubRegion } from '../../../types/map'

function RouteRightPanel({
  routeList, selectedRouteIdx, setSelectedRouteIdx, collapsedRoutes, toggleRouteCard,
  handleNewRoute, handleUndoRoute, handleDeleteRoute, onEditWaypoint,
}: RegionEditor['routePanel']) {
  return (
    <div className="ed-route-panel">
      <div className="ed-panel-header">
        <span className="ed-route-marker" />
        <span className="ed-route-title">航道</span>
        <span className="ed-route-count">— {routeList.length}条</span>
      </div>
      <div className="ed-panel-scroll">
        {routeList.map((sr: SubRegion, i: number) => {
          const collapsed = collapsedRoutes.has(sr.name)
          const sel = selectedRouteIdx === i
          const waypoints: [number, number][] = sr.vertices || []
          return (
            <div key={sr.name}
              className="ed-shape-card" data-selected={sel}>
              <div className="ed-route-row">
                <span onClick={() => toggleRouteCard(sr.name)} className="ed-arrow" data-selected={sel} data-collapsed={collapsed}
                >▶</span>
                <span className="ed-shape-dot" data-selected={sel} />
                <span onClick={() => setSelectedRouteIdx(sel ? null : i)} className="ed-shape-name" data-selected={sel}>{sr.name}</span>
                <span className="ed-waypoint-count">{waypoints.length}</span>
                {sel && <span className="ed-drawing">● 绘制中</span>}
              </div>
              {!collapsed && (
                <div className="ed-shape-body">
                  <div className="ed-divider" />
                  {waypoints.length === 0 ? (
                    <div className="ed-waypoints-empty">暂无关键点，请先在星图上绘制</div>
                  ) : (
                    waypoints.map((wp, wi) => (
                      <div key={wi} className="ed-list-item"
                        onClick={() => onEditWaypoint(sr.name, wi, wp)}
                      >
                        <span className="ed-waypoint-index">{wi + 1}</span>
                        <span className="ed-waypoint-dot" />
                        <span className="ed-waypoint-position">
                          [{wp[0].toFixed(2)}, {wp[1].toFixed(2)}]
                        </span>
                        <span className="ed-waypoint-kind">关键点</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )
        })}
        {!routeList.length && <div className="ed-routes-empty">该星区下暂无航道</div>}
      </div>
      <div className="ed-panel-footer">
        <button onClick={handleNewRoute} className="draw-action draw-route">+ 新建航道</button>
        <button onClick={handleUndoRoute} disabled={selectedRouteIdx === null || !routeList[selectedRouteIdx]?.vertices.length} className="draw-action draw-undo">↩ 撤销上一点</button>
        <button onClick={handleDeleteRoute} disabled={selectedRouteIdx === null} className="draw-action draw-delete">✕ 删除选中</button>
      </div>
    </div>
  )
}

export default RouteRightPanel
