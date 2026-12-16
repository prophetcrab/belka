import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { useElementSize } from '../../hooks/useElementSize'
import { MAX_ZOOM, flyBetween, wheelFactor, type bounds, type Point } from './mapGeometry'

const home = { x: 0, y: 0, zoom: 1 }
const detailInset = 54

// 只改变时间进度，保留两端的视图。返回时从当前帧沿原路倒放。
export function useFlight(target: number) {
  const [time, setTime] = useState(target)
  const request = useRef(0)

  function finish() {
    cancelAnimationFrame(request.current)
    setTime(target)
  }

  useLayoutEffect(() => {
    const from = time
    if (from === target) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) {
      setTime(target)
      return
    }
    const start = performance.now()
    function tick(now: number) {
      const distance = Math.max(0, now - start) / 600
      const next = target ? Math.min(1, from + distance) : Math.max(0, from - distance)
      setTime(next)
      if (next !== target) request.current = requestAnimationFrame(tick)
    }
    request.current = requestAnimationFrame(tick)
    motion.addEventListener('change', finish)
    return () => {
      cancelAnimationFrame(request.current)
      motion.removeEventListener('change', finish)
    }
  }, [target])
  return { time, moving: time !== target, finish }
}

function limit(view: typeof home) {
  const edge = .5 * (view.zoom - 1)
  const clamp = (v: number) => Math.min(edge, Math.max(-edge, v))
  return { x: clamp(view.x), y: clamp(view.y), zoom: view.zoom }
}

/** 平移量用视窗宽高的比例表示。缩放时保持指针指向同一个坐标。 */
function zoomAt(v: typeof home, factor: number, x = 0, y = 0) {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, v.zoom * factor))
  return limit({ x: x + (v.x - x) * zoom / v.zoom, y: y + (v.y - y) * zoom / v.zoom, zoom })
}

type Box = ReturnType<typeof bounds>

function project(box: Box, view: typeof home, width: number, height: number, detail: number) {
  const top = detail * detailInset
  const available = height - top
  const fit = Math.max(1, Math.min((width - 32) / box.width, (available - 40) / box.height))
  const scale = fit * view.zoom
  const x = width * (.5 + view.x) - box.x * scale
  const y = top + available * (.5 + view.y) - box.y * scale
  return { x, y, scale, detail }
}

function useChartSize() {
  const svg = useRef<SVGSVGElement>(null)
  const size = useElementSize(svg, { width: 640, height: 440 })
  return { svg, ...size }
}

// 概览随面板调整取景，滚轮仍用于阅读页面。
export function useOverviewChart(empire: Box) {
  const { svg, width, height } = useChartSize()
  return { svg, width, height, ...project(empire, home, width, height, 0), moving: false, overviewZoom: 1 }
}

export function useChart(empire: Box, sector: Box, detail: boolean) {
  const { svg, width, height } = useChartSize()
  const [overview, setOverview] = useState(home)
  const [local, setLocal] = useState(home)
  const view = detail ? local : overview
  const setView = detail ? setLocal : setOverview
  const drag = useRef<{ id: number; x: number; y: number; start: typeof home } | null>(null)
  const moved = useRef(false)
  const top = detail ? detailInset : 0
  const available = height - top
  const wide = project(empire, overview, width, height, 0)
  const close = project(sector, local, width, height, 1)
  const { time, moving, finish } = useFlight(Number(detail))
  const camera = flyBetween(wide, close, time)
  useLayoutEffect(() => {
    if (!detail && !moving) setLocal(home)
    drag.current = null
  }, [detail, moving])

  useEffect(() => {
    const el = svg.current!
    function wheel(event: WheelEvent) {
      event.preventDefault()
      if (moving) return
      const rect = el.getBoundingClientRect()
      const px = (event.clientX - rect.left) / rect.width - .5
      const py = ((event.clientY - rect.top) * height / rect.height - top) / available - .5
      const factor = wheelFactor(event, rect.height)
      setView(v => zoomAt(v, factor, px, py))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [available, height, top, setView, moving])

  function startDrag(e: PointerEvent<SVGSVGElement>) {
    if (moving || e.button !== 0 || !e.isPrimary) return
    moved.current = false
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: view }
  }

  function pan(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId || !e.buttons) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!moved.current && Math.hypot(dx, dy) < 4) return
    if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId)
    moved.current = true
    setView(limit({ zoom: d.start.zoom, x: d.start.x + dx / width, y: d.start.y + dy / available }))
  }

  function endDrag() {
    drag.current = null
  }

  function locate(point: Point) {
    finish()
    const zoom = Math.max(4, local.zoom)
    const scale = close.scale * zoom / local.zoom
    setLocal(limit({ zoom, x: (sector.x - point.x) * scale / width, y: (sector.y - point.y) * scale / available }))
  }

  return {
    svg, width, height, ...camera, top: detailInset * camera.detail, zoom: view.zoom, moving, locate,
    localZoom: local.zoom, overviewZoom: camera.scale / wide.scale * overview.zoom,
    reset: () => { finish(); setView(home) },
    zoomBy: (factor: number) => { finish(); setView(v => zoomAt(v, factor)) },
    events: {
      onPointerDown: startDrag, onPointerMove: pan, onPointerUp: endDrag, onPointerCancel: endDrag,
      onClickCapture: (e: React.MouseEvent) => { if (moved.current && e.detail) e.stopPropagation() },
    },
  }
}
