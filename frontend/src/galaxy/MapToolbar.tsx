import { useState } from 'react'
import { names, type Filterable, type Layer, type useMapLayers } from './mapLayers'

function ToolButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button
      aria-pressed={active}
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
      aria-pressed={active}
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

interface Props {
  regions: { id: string; name: string }[]
  map: ReturnType<typeof useMapLayers>
  onHideRegions: () => void
}

function MapToolbar({ regions, map, onHideRegions }: Props) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [tab, setTab] = useState<Filterable>('district')
  const { layers, filters, toggle, filter } = map
  const tabs = (['district', 'route'] as const).filter(k => layers[k])
  const current = layers[tab] ? tab : tabs[0]

  function toggleLayer(layer: Layer) {
    if (layer === 'region' && layers.region) onHideRegions()
    if ((layer === 'district' || layer === 'route') && !layers[layer]) setTab(layer)
    toggle(layer)
  }

  return (
    <div className="absolute bottom-5 right-5 z-20" style={{ fontFamily: 'monospace' }}>
      {open && current && (
        <div style={{
          position: 'absolute', bottom: 0, right: '100%', marginRight: 12, padding: 6,
          width: 'min(210px, calc(100vw - 152px))', maxHeight: 'min(380px, 80vh)', overflowY: 'auto', borderRadius: 10,
          border: '1px solid rgba(34,211,238,0.25)', background: 'rgba(0,10,18,0.86)',
          backdropFilter: 'blur(14px)', boxShadow: '0 0 30px -10px rgba(34,211,238,0.2)',
        }}>
          <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
            {tabs.map(k => (
              <ToolButton key={k} label={names[k] + '筛选'} active={current === k} onClick={() => setTab(k)} />
            ))}
          </div>
          <DistrictToggleBtn name="全部星区" active={!filters[current].length} onClick={() => filter(current, null)} />
          {regions.map(r => (
            <DistrictToggleBtn key={r.id} name={r.name} active={filters[current].includes(r.id)}
              onClick={() => filter(current, r.id)} />
          ))}
        </div>
      )}

      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
          {(Object.keys(names) as Layer[]).map(k => (
            <ToolButton key={k} label={names[k]} active={layers[k]} onClick={() => toggleLayer(k)} />
          ))}
        </div>
      )}

      {/* 主按钮 */}
      <button
        aria-expanded={open}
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
