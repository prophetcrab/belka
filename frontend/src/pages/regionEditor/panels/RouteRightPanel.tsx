import type { SubRegion } from '../types'
import { btnSm } from './shared'

function RouteRightPanel({ routeRegionId: _routeRegionId, routeList, selectedRouteIdx, setSelectedRouteIdx, collapsedRoutes, toggleRouteCard, handleNewRoute, handleUndoRoute, handleDeleteRoute, onEditWaypoint }: any) {
  const B = 'rgba(180,210,240,0.12)'
  const selBorder = 'rgba(34,211,238,0.3)'
  return (
    <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 20, width: 340, height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', background: 'rgba(8,18,28,0.7)', backdropFilter: 'blur(20px) saturate(1.2)', border: '1px solid rgba(34,211,238,0.12)', borderRadius: 14, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 14px 12px', borderBottom: `1px solid ${B}`, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 4, height: 18, background: 'linear-gradient(180deg, rgba(34,211,238,0.6), rgba(103,232,249,0.3))', borderRadius: 2 }} />
        <span style={{ fontSize: 13, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.08em', fontWeight: 600 }}>航道</span>
        <span style={{ fontSize: 10, color: 'rgba(34, 211, 238, 0.55)', letterSpacing: '0.06em' }}>— {routeList.length}条</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {routeList.map((sr: SubRegion, i: number) => {
          const collapsed = collapsedRoutes.has(sr.name)
          const sel = selectedRouteIdx === i
          const waypoints: [number, number][] = sr.vertices || []
          return (
            <div key={sr.name}
              onMouseEnter={e => { if (sel) return; const t = e.currentTarget as HTMLElement; t.style.borderColor = 'rgba(34,211,238,0.4)'; t.style.background = 'rgba(34,211,238,0.05)'; t.style.boxShadow = '0 0 16px rgba(34,211,238,0.18), inset 0 0 12px rgba(34,211,238,0.04)' }}
              onMouseLeave={e => { if (sel) return; const t = e.currentTarget as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.05)'; t.style.background = 'rgba(255,255,255,0.01)'; t.style.boxShadow = 'none' }}
              style={{ borderRadius: 10, overflow: 'hidden', flexShrink: 0, cursor: 'pointer', border: sel ? `1px solid ${selBorder}` : `1px solid rgba(34,211,238,0.1)`, background: sel ? 'rgba(34,211,238,0.04)' : 'rgba(255,255,255,0.01)', boxShadow: sel ? '0 0 14px rgba(34,211,238,0.12)' : '0 0 6px rgba(34,211,238,0.04)', transition: 'all 0.25s ease' }}>
              <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8, userSelect: 'none' }}>
                <span onClick={() => toggleRouteCard(sr.name)} style={{ fontSize: 10, color: sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)', cursor: 'pointer', transition: 'transform 0.25s ease, color 0.2s', transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)', lineHeight: 1, padding: '3px 5px', borderRadius: 4 }}
                  onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(34,211,238,0.6)'}
                  onMouseLeave={e => (e.target as HTMLElement).style.color = sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)'}
                >▶</span>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)', flexShrink: 0, transition: 'all 0.2s', boxShadow: sel ? '0 0 6px rgba(103,232,249,0.3)' : 'none' }} />
                <span onClick={() => setSelectedRouteIdx(sel ? null : i)} style={{ fontSize: 13, cursor: 'pointer', flex: 1, fontWeight: sel ? 600 : 400, color: sel ? 'rgba(220,235,250,0.8)' : 'rgba(180,210,240,0.45)', letterSpacing: '0.04em', transition: 'color 0.2s' }}>{sr.name}</span>
                <span style={{ fontSize: 10, color: 'rgba(34, 211, 238, 0.55)', fontFamily: 'Consolas, monospace', letterSpacing: '0.06em', background: 'rgba(255,255,255,0.02)', padding: '2px 6px', borderRadius: 3 }}>{waypoints.length}</span>
                {sel && <span style={{ fontSize: 9, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.08em' }}>● 绘制中</span>}
              </div>
              {!collapsed && (
                <div style={{ padding: '2px 12px 12px 32px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ width: '100%', height: 1, background: 'rgba(180,210,240,0.04)', marginBottom: 2 }} />
                  {waypoints.length === 0 ? (
                    <div style={{ padding: '8px 0', textAlign: 'center', fontSize: 11, color: 'rgba(34, 211, 238, 0.35)', letterSpacing: '0.04em', fontStyle: 'italic' }}>暂无关键点，请先在星图上绘制</div>
                  ) : (
                    waypoints.map((wp, wi) => (
                      <div key={wi} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '4px 8px', borderRadius: 5, background: 'rgba(255,255,255,0.012)', transition: 'background 0.15s', cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(34,211,238,0.04)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.012)'}
                        onClick={() => onEditWaypoint(sr.name, wi, wp)}
                      >
                        <span style={{ fontSize: 9, color: 'rgba(34, 211, 238, 0.55)', flexShrink: 0, fontFamily: 'Consolas, monospace' }}>{wi + 1}</span>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(34,211,238,0.3)', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontSize: 11, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.03em', fontFamily: 'Consolas, monospace' }}>
                          [{wp[0].toFixed(2)}, {wp[1].toFixed(2)}]
                        </span>
                        <span style={{ fontSize: 8, color: 'rgba(34, 211, 238, 0.55)', letterSpacing: '0.04em' }}>关键点</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )
        })}
        {!routeList.length && <div style={{ fontSize: 13, color: 'rgba(34, 211, 238, 0.55)', textAlign: 'center', padding: 32, fontStyle: 'italic', letterSpacing: '0.04em' }}>该星区下暂无航道</div>}
      </div>
      <div style={{ padding: '10px 12px', borderTop: `1px solid ${B}`, flexShrink: 0, display: 'flex', gap: 5 }}>
        <button onClick={handleNewRoute} style={btnSm('rgba(34,211,238,0.6)')}>+ 新建航道</button>
        <button onClick={handleUndoRoute} disabled={selectedRouteIdx === null || !routeList[selectedRouteIdx]?.vertices.length} style={btnSm('#fbbf24', selectedRouteIdx === null || !routeList[selectedRouteIdx]?.vertices.length)}>↩ 撤销上一点</button>
        <button onClick={handleDeleteRoute} disabled={selectedRouteIdx === null} style={btnSm('#f87171', selectedRouteIdx === null)}>✕ 删除选中</button>
      </div>
    </div>
  )
}

export default RouteRightPanel
