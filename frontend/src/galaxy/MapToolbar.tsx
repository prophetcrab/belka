import { useState } from 'react'

function ToolButton({ label, active, onClick }: { label: string; active: boolean; onClick?: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 12px', borderRadius: 6,
        border: h ? '1px solid rgba(6,182,212,0.4)' : '1px solid rgba(6,182,212,0.15)',
        background: active ? 'rgba(6,182,212,0.15)' : h ? 'rgba(6,182,212,0.08)' : 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)',
        color: active ? '#a5f3fc' : h ? 'rgba(200,240,255,0.7)' : 'rgba(180,210,230,0.4)',
        fontSize: 12, letterSpacing: '0.06em',
        cursor: 'pointer', transition: 'all 0.25s ease',
        boxShadow: h ? '0 0 12px -4px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(-2px)' : 'none',
      }}
    >
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: active ? '#22d3ee' : 'rgba(255,255,255,0.2)',
        boxShadow: active ? '0 0 6px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.25s ease',
      }} />
      {label}
    </button>
  )
}

function DistrictToggleBtn({ name, active, onClick }: { name: string; active: boolean; onClick: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '7px 12px', borderRadius: 0, cursor: 'pointer',
        fontSize: 12, letterSpacing: '0.05em', border: 'none',
        background: active ? 'rgba(6,182,212,0.12)' : h ? 'rgba(6,182,212,0.06)' : 'transparent',
        color: active ? '#a5f3fc' : h ? 'rgba(200,240,255,0.7)' : 'rgba(160,200,220,0.5)',
        transition: 'all 0.2s ease', width: '100%', textAlign: 'left',
      }}
    >
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: active ? '#22d3ee' : 'rgba(255,255,255,0.15)',
        boxShadow: active ? '0 0 6px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.2s ease',
      }} />
      {name}
    </button>
  )
}

/** 地图工具栏 */
function MapToolbar({ showRegions, onToggleRegions, showDistricts, onToggleDistricts, districtFilter, onToggleDistrictRegion, showRoutes, onToggleRoutes, routeFilter, onToggleRouteRegion, regions }: {
  showRegions: boolean
  onToggleRegions: () => void
  showDistricts: boolean
  onToggleDistricts: () => void
  districtFilter: string[]
  onToggleDistrictRegion: (regionId: string) => void
  showRoutes: boolean
  onToggleRoutes: () => void
  routeFilter: string[]
  onToggleRouteRegion: (regionId: string) => void
  /** 星区列表来自 /api/regions，改名后菜单即刻同步（不再维护一份写死的名字表） */
  regions: { id: string; name: string }[]
}) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)

  const tools = [
    { id: 'nations', label: '国家', active: false },
    { id: 'regions', label: '星区', active: showRegions, onClick: onToggleRegions },
    { id: 'districts', label: '航区', active: showDistricts, onClick: onToggleDistricts },
    { id: 'routes', label: '航道', active: showRoutes, onClick: onToggleRoutes },
    { id: 'worlds', label: '世界', active: false },
  ]

  return (
    <div className="absolute bottom-5 right-5 z-20" style={{ fontFamily: 'monospace' }}>
      {/* 航区子菜单 */}
      <div style={{
        position: 'absolute', bottom: 0, right: '100%',
        marginRight: 12,
        overflow: 'hidden',
        maxHeight: open && showDistricts ? 340 : 0,
        opacity: open && showDistricts ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        borderRadius: 10,
        border: open && showDistricts ? '1px solid rgba(234,179,8,0.25)' : '1px solid transparent',
        background: 'rgba(0,10,18,0.75)',
        backdropFilter: 'blur(14px)',
        boxShadow: open && showDistricts ? '0 0 30px -10px rgba(234,179,8,0.2)' : 'none',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 0,
          padding: open && showDistricts ? 6 : 0, minWidth: 150,
        }}>
          <div style={{
            fontSize: 10, letterSpacing: '0.1em', color: 'rgba(234, 179, 8, 0.76)',
            padding: '4px 10px 6px',
          }}>
            航区图层
          </div>
          {regions.map(r => (
            <DistrictToggleBtn
              key={r.id}
              name={r.name}
              active={districtFilter.length === 0 || districtFilter.includes(r.id)}
              onClick={() => onToggleDistrictRegion(r.id)}
            />
          ))}
        </div>
      </div>

      {/* 航道子菜单 */}
      <div style={{
        position: 'absolute', bottom: 0, right: '100%',
        marginRight: 12,
        overflow: 'hidden',
        maxHeight: open && showRoutes ? 340 : 0,
        opacity: open && showRoutes ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        borderRadius: 10,
        border: open && showRoutes ? '1px solid rgba(34,211,238,0.25)' : '1px solid transparent',
        background: 'rgba(0,10,18,0.75)',
        backdropFilter: 'blur(14px)',
        boxShadow: open && showRoutes ? '0 0 30px -10px rgba(34,211,238,0.2)' : 'none',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 0,
          padding: open && showRoutes ? 6 : 0, minWidth: 150,
        }}>
          <div style={{
            fontSize: 10, letterSpacing: '0.1em', color: 'rgba(34, 211, 238, 0.76)',
            padding: '4px 10px 6px',
          }}>
            航道图层
          </div>
          {regions.map(r => (
            <DistrictToggleBtn
              key={r.id}
              name={r.name}
              active={routeFilter.length === 0 || routeFilter.includes(r.id)}
              onClick={() => onToggleRouteRegion(r.id)}
            />
          ))}
        </div>
      </div>

      {/* 展开的工具栏 */}
      <div style={{
        overflow: 'hidden',
        maxHeight: open ? 240 : 0,
        opacity: open ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        marginBottom: open ? 8 : 0,
        display: 'flex', flexDirection: 'column', gap: 4,
      }}>
        {tools.map(t => (
          <ToolButton key={t.id} label={t.label} active={t.active} onClick={t.onClick} />
        ))}
      </div>

      {/* 主按钮 */}
      <button
        onClick={() => setOpen(v => !v)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px', borderRadius: 8,
          border: hovered || open ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.2)',
          background: open
            ? 'rgba(6,182,212,0.12)'
            : hovered ? 'rgba(6,182,212,0.08)' : 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(10px)',
          color: open ? '#a5f3fc' : hovered ? 'rgba(200,240,255,0.8)' : 'rgba(180,210,230,0.5)',
          fontSize: 13, letterSpacing: '0.08em',
          cursor: 'pointer', transition: 'all 0.3s ease',
          boxShadow: hovered || open ? '0 0 16px -4px rgba(6,182,212,0.25)' : 'none',
          fontFamily: 'monospace',
        }}
      >
        <span style={{
          fontSize: 10,
          transform: open ? 'rotate(90deg)' : 'none',
          transition: 'transform 0.3s ease',
        }}>
          ▸
        </span>
        地图图层
      </button>
    </div>
  )
}

export default MapToolbar
