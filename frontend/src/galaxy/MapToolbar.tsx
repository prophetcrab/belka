import { useEffect, useRef, useState } from 'react'
import { names, type Filterable, type Layer, type useMapLayers } from './mapLayers'
import './mapToolbar.css'

const layerKeys = Object.keys(names) as Layer[]
const icons = {
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  nation: 'M5 22V4c5-5 9 4 15-1v11c-6 5-10-4-15 1',
  region: 'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
  district: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  route: 'M7 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0H17a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7H17 M21 19a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  world: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3c5 4 5 14 0 18-5-4-5-14 0-18z',
  chevron: 'M5 15l7-7 7 7',
  check: 'M4 12l5 5L20 6',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  )
}

interface Props {
  regions: { id: string; name: string }[]
  map: ReturnType<typeof useMapLayers>
  onHideRegions: () => void
}

export default function MapToolbar({ regions, map, onHideRegions }: Props) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Filterable>('district')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const { layers, filters, toggle, filter } = map
  const active = layerKeys.filter(k => layers[k])
  const tabs = (['district', 'route'] as const).filter(k => layers[k])
  const current = layers[tab] ? tab : tabs[0]

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // 先收起图层，避免同时退出俯视或星区详情。
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  function toggleLayer(layer: Layer) {
    if (layer === 'region' && layers.region) onHideRegions()
    if ((layer === 'district' || layer === 'route') && !layers[layer]) setTab(layer)
    toggle(layer)
  }

  return (
    <div className="map-toolbar" ref={root}>
      <button className="map-trigger" ref={trigger} aria-expanded={open} aria-label="地图图层"
        aria-describedby="map-layer-count" aria-controls={open ? 'map-layers' : undefined}
        onClick={() => setOpen(value => !value)}>
        <Icon name="layers" />
        地图图层
        <span id="map-layer-count" aria-live="polite">
          <span className="sr-only">已开启</span>{String(active.length).padStart(2, '0')}<span className="sr-only">层</span>
        </span>
        <Icon name="chevron" />
      </button>
      {open && (
        <div className="map-tray" id="map-layers" role="group" aria-label="地图图层">
          <div className="map-options">
            {layerKeys.map(key => (
              <button key={key} aria-pressed={layers[key]} onClick={() => toggleLayer(key)}>
                <Icon name={key} />
                {names[key]}
              </button>
            ))}
          </div>
          {current && (
            <div className="map-filter">
              <div className="map-filter-tabs">
                {tabs.map(key => (
                  <button key={key} aria-pressed={current === key} onClick={() => setTab(key)}>
                    {names[key]}筛选
                  </button>
                ))}
              </div>
              <div className="map-regions" role="group" aria-label={names[current] + '筛选'}>
                {[{ id: null, name: '全部星区' }, ...regions].map(({ id, name }) => (
                  <button key={id ?? 'all'} onClick={() => filter(current, id)}
                    aria-pressed={id === null ? !filters[current].length : filters[current].includes(id)}>
                    <Icon name="check" />
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
