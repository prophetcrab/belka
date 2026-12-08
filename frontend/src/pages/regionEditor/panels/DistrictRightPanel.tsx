import type { SubRegion, World } from '../types'
import { btnSm } from './shared'

function DistrictRightPanel({ distList, distRegionId, worlds, collapsedDists, selectedDistIdx, setSelectedDistIdx, toggleDistCard, handleCreateWorld, handleDeleteWorld, handleEditWorld, handleNewDistrict, handleUndoDist, handleDeleteDist, onEditDistrict }: any) {
  const B = 'rgba(180,210,240,0.12)'
  const selBorder = 'rgba(60,160,255,0.25)'
  return (
    <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 20, width: 340, height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', background: 'rgba(8,18,28,0.7)', backdropFilter: 'blur(20px) saturate(1.2)', border: '1px solid rgba(60,160,255,0.12)', borderRadius: 14, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
      {/* 标题栏 */}
      <div style={{ padding: '14px 14px 12px', borderBottom: `1px solid ${B}`, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 4, height: 18, background: 'linear-gradient(180deg, rgba(60,160,255,0.6), rgba(180,210,240,0.3))', borderRadius: 2 }} />
        <span style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.08em', fontWeight: 600 }}>航区</span>
        <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)', letterSpacing: '0.06em' }}>— {distList.length}个</span>
      </div>

      {/* 卡片列表 */}
      <div style={{ flex: 1, overflow: 'auto', padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {distList.map((sr: SubRegion, i: number) => {
          const wk = `${distRegionId}/${sr.name}`
          const wList = worlds[wk] || []
          const collapsed = collapsedDists.has(sr.name)
          const sel = selectedDistIdx === i
          return (
            <div key={sr.name}
              onMouseEnter={e => {
                if (sel) return; const t = e.currentTarget as HTMLElement
                t.style.borderColor = 'rgba(60,160,255,0.4)'; t.style.background = 'rgba(60,160,255,0.05)'; t.style.boxShadow = '0 0 16px rgba(60,160,255,0.18), inset 0 0 12px rgba(60,160,255,0.04)'
              }}
              onMouseLeave={e => {
                if (sel) return; const t = e.currentTarget as HTMLElement
                t.style.borderColor = 'rgba(180,210,240,0.05)'; t.style.background = 'rgba(255,255,255,0.01)'; t.style.boxShadow = 'none'
              }}
              style={{
                borderRadius: 10, overflow: 'hidden', flexShrink: 0, cursor: 'pointer',
                border: sel ? `1px solid ${selBorder}` : `1px solid rgba(60,160,255,0.1)`,
                background: sel ? 'rgba(180,210,240,0.04)' : 'rgba(255,255,255,0.01)',
                boxShadow: sel ? '0 0 14px rgba(60,160,255,0.12)' : '0 0 6px rgba(60,160,255,0.04)',
                transition: 'all 0.25s ease',
              }}>
              <div style={{
                padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8,
                userSelect: 'none',
                background: 'transparent',
              }}>
                <span onClick={() => toggleDistCard(sr.name)} style={{
                  fontSize: 10, color: sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)',
                  cursor: 'pointer', transition: 'transform 0.25s ease, color 0.2s',
                  transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                  lineHeight: 1, padding: '3px 5px', borderRadius: 4,
                }}
                  onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(60,160,255,0.6)'}
                  onMouseLeave={e => (e.target as HTMLElement).style.color = sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)'}
                >▶</span>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)', flexShrink: 0, transition: 'all 0.2s', boxShadow: sel ? '0 0 6px rgba(180,210,240,0.3)' : 'none' }} />
                <span onClick={() => setSelectedDistIdx(sel ? null : i)} style={{
                  fontSize: 13, cursor: 'pointer', flex: 1, fontWeight: sel ? 600 : 400,
                  color: sel ? 'rgba(220,235,250,0.8)' : 'rgba(180,210,240,0.45)',
                  letterSpacing: '0.04em', transition: 'color 0.2s',
                }}>{sr.name}</span>
                <button onClick={(e) => { e.stopPropagation(); onEditDistrict(sr.name) }} style={{
                  fontSize: 10, padding: '2px 8px', borderRadius: 4, cursor: 'pointer',
                  border: '1px solid rgba(6,182,212,0.15)', background: 'rgba(6,182,212,0.04)',
                  color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em',
                  transition: 'all 0.2s', lineHeight: 1.4,
                }}
                  onMouseEnter={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(6,182,212,0.5)'; t.style.background = 'rgba(6,182,212,0.14)'; t.style.color = 'rgba(6,182,212,0.8)' }}
                  onMouseLeave={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(6,182,212,0.15)'; t.style.background = 'rgba(6,182,212,0.04)'; t.style.color = 'rgba(6,182,212,0.45)' }}
                >编辑</button>
                <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)', fontFamily: 'Consolas, monospace', letterSpacing: '0.06em', background: 'rgba(255,255,255,0.02)', padding: '2px 6px', borderRadius: 3 }}>
                  {sr.vertices.length}
                </span>
                {sel && <span style={{ fontSize: 9, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.08em' }}>● 绘制中</span>}
              </div>
              {!collapsed && (
                <div style={{ padding: '2px 12px 12px 32px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ width: '100%', height: 1, background: 'rgba(180,210,240,0.04)', marginBottom: 2 }} />
                  {wList.map((w: World, wi: number) => (
                    <div key={wi} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '4px 8px', borderRadius: 5, background: 'rgba(255,255,255,0.012)', transition: 'background 0.15s', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.012)'}
                      onDoubleClick={() => handleEditWorld(sr.name, w.name)}
                      title="双击编辑"
                    >
                      <span style={{ fontSize: 9, color: 'rgba(60, 160, 255, 0.55)', flexShrink: 0 }}>✦</span>
                      <span style={{ flex: 1, fontSize: 11, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.03em' }}>{w.name || '(未命名)'}</span>
                      <button onClick={() => handleDeleteWorld(sr.name, w.name)}
                        style={{ padding: '2px 6px', fontSize: 10, background: 'transparent', color: 'rgba(248, 113, 113, 0.55)', border: 'none', borderRadius: 3, cursor: 'pointer', transition: 'color 0.15s', lineHeight: 1 }}
                        onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(248,113,113,0.6)'}
                        onMouseLeave={e => (e.target as HTMLElement).style.color = 'rgba(248,113,113,0.2)'}
                      >✕</button>
                    </div>
                  ))}
                  <button onClick={() => handleCreateWorld(sr.name)} style={{
                    padding: '6px 12px', borderRadius: 6, fontSize: 11, cursor: 'pointer',
                    border: `1px dashed rgba(180,210,240,0.12)`, background: 'rgba(180,210,240,0.02)',
                    color: 'rgba(60, 160, 255, 0.66)', letterSpacing: '0.05em',
                    transition: 'all 0.2s', textAlign: 'left',
                  }}
                    onMouseEnter={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.3)'; t.style.color = 'rgba(60,160,255,0.6)'; t.style.background = 'rgba(180,210,240,0.05)' }}
                    onMouseLeave={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.12)'; t.style.color = 'rgba(60,160,255,0.35)'; t.style.background = 'rgba(180,210,240,0.02)' }}
                  >+ 新建世界</button>
                </div>
              )}
            </div>
          )
        })}
        {!distList.length && (
          <div style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 32, fontStyle: 'italic', letterSpacing: '0.04em' }}>
            该星区下暂无航区
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div style={{ padding: '10px 12px', borderTop: `1px solid ${B}`, flexShrink: 0, display: 'flex', gap: 5 }}>
        <button onClick={handleNewDistrict} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建航区</button>
        <button onClick={handleUndoDist} disabled={selectedDistIdx === null || !distList[selectedDistIdx]?.vertices.length}
          style={btnSm('#fbbf24', selectedDistIdx === null || !distList[selectedDistIdx]?.vertices.length)}>↩ 撤销上一点</button>
        <button onClick={handleDeleteDist} disabled={selectedDistIdx === null}
          style={btnSm('#f87171', selectedDistIdx === null)}>✕ 删除选中</button>
      </div>
    </div>
  )
}

export default DistrictRightPanel
