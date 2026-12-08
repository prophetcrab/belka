import { useState } from 'react'

function WaypointEditPopup({ routeName, regionId: _regionId, idx, pos, onClose }: { routeName: string; regionId: string; idx: number; pos: [number, number]; onClose: () => void }) {
  const [hovered, setHovered] = useState(false)
  const wptName = `${routeName}·#${idx + 1}`

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{ transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', inset: -6, borderRadius: 18, background: hovered ? 'rgba(34,211,238,0.22)' : 'rgba(34,211,238,0.1)', filter: 'blur(12px)', pointerEvents: 'none', transition: 'background 0.4s ease' }} />
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              width: 480, borderRadius: 16, position: 'relative',
              border: hovered ? '1px solid rgba(34,211,238,0.5)' : '1px solid rgba(34,211,238,0.25)',
              background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
              backdropFilter: 'blur(8px)',
              boxShadow: hovered ? '0 0 80px -20px rgba(34,211,238,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(34,211,238,0.2)' : '0 0 60px -20px rgba(34,211,238,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(34,211,238,0.12)',
              transition: 'all 0.4s ease',
            }}>
            <div style={{ position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5, background: 'linear-gradient(90deg, transparent, rgba(34,211,238,0.4), transparent)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4, border: '1.5px solid rgba(34,211,238,0.8)', boxShadow: '0 0 20px -4px rgba(34,211,238,0.6), 0 0 40px -10px rgba(34,211,238,0.3), inset 0 0 24px -10px rgba(34,211,238,0.4)' }} />
            <div style={{ position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4, border: '1px solid rgba(34,211,238,0.45)', boxShadow: '0 0 10px -2px rgba(34,211,238,0.3)' }} />
            <div style={{
              position: 'relative', zIndex: 3, margin: 10, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)', border: '1px solid rgba(34,211,238,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(34,211,238,0.1)',
              padding: 24, display: 'flex', flexDirection: 'column', gap: 18,
            }}>
              {/* 标题栏 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <div style={{ fontSize: 20, color: 'rgba(34, 211, 238, 0.88)', letterSpacing: '0.1em', fontWeight: 600 }}>航道关键点</div>
                <span style={{ fontSize: 14, color: 'rgba(200, 220, 240, 0.66)', letterSpacing: '0.04em' }}>— {wptName}</span>
                <div style={{ flex: 1 }} />
                <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255, 255, 255, 0.66)', fontSize: 14 }}>关闭</button>
              </div>

              {/* 基本信息 */}
              <div style={{ padding: 16, borderRadius: 10, border: '1px solid rgba(34,211,238,0.15)', background: 'rgba(34,211,238,0.04)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', color: 'rgba(34, 211, 238, 0.76)', paddingBottom: 8, borderBottom: '1px solid rgba(34,211,238,0.1)' }}>坐标信息</div>
                <div style={{ display: 'flex', gap: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>X</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>{pos[0].toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>Z</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>{pos[1].toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>序号</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>#{idx + 1} / 所属 {routeName}</span>
                  </div>
                </div>
              </div>

              {/* 编辑内容 —— 待定 */}
              <div style={{
                padding: 32, borderRadius: 10,
                border: '1px dashed rgba(34,211,238,0.12)',
                background: 'rgba(34,211,238,0.02)',
                textAlign: 'center',
                color: 'rgba(34, 211, 238, 0.55)', fontSize: 14,
                letterSpacing: '0.06em', fontStyle: 'italic',
              }}>
                编辑内容待定...
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WaypointEditPopup
