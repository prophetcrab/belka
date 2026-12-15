import { MAX_ZOOM } from './mapGeometry'

export default function MapControls({ zoom, zoomBy, reset, minZoom = 1 }: {
  zoom: number; zoomBy: (factor: number) => void; reset: () => void; minZoom?: number
}) {
  return (
    <div className="atlas-controls">
      <button aria-label="缩小地图" title="缩小" disabled={zoom <= minZoom} onClick={() => zoomBy(1 / 1.5)}>−</button>
      <span>{Math.round(zoom * 100)}%</span>
      <button aria-label="放大地图" title="放大" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(1.5)}>+</button>
      <button aria-label="重置地图" title="重置地图" onClick={reset}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 8V3H8 M12 3H17V8 M17 12V17H12 M8 17H3V12" />
          <circle cx="10" cy="10" r="2.2" />
        </svg>
      </button>
    </div>
  )
}
