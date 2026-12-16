import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Vector3 } from 'three'
import { MIN_INTERIOR_ZOOM, districtOrientation, type OrbitView } from './districtCamera'
import { MAX_ZOOM, wheelFactor } from './mapGeometry'

const home = { zoom: 1, x: 0, y: 0 }
const turnSpeed = .009

function minZoom(view: OrbitView) {
  return view.interior > 0 ? MIN_INTERIOR_ZOOM : 1
}

export function useDistrictOrbit(center: Vector3, initial: '区内' | '斜视' = '区内') {
  const angles = useMemo(() => ({
    区内: districtOrientation(center),
    斜视: { yaw: -.58, pitch: .5, interior: 0 },
    俯视: { yaw: 0, pitch: Math.PI / 2, interior: 0 },
    侧视: { yaw: 0, pitch: 0, interior: 0 },
  }), [center])
  const orbit = useOrbitView(angles[initial])
  return { ...orbit, angles }
}

type Orientation = Pick<OrbitView, 'yaw' | 'pitch' | 'interior'>

export function useOrbitView(initial: Orientation, minPitch = -Math.PI / 2) {
  const plot = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; pan: boolean; start: OrbitView } | null>(null)
  const frame = useRef(0)
  const [view, setView] = useState({ ...home, ...initial })

  // 自由旋转若已转过多圈，切回预设时只走最短的角度。
  function orient(angle: Orientation) {
    const next = { ...home, ...angle }
    cancelAnimationFrame(frame.current)
    if (view.yaw === angle.yaw && view.pitch === angle.pitch && view.interior === angle.interior && view.zoom === 1) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setView(next)
    const delta = next.yaw - view.yaw
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    const start = performance.now()
    function tick(now: number) {
      const t = Math.max(0, (now - start) / 360)
      if (t >= 1) return setView(next)
      const k = t * t * (3 - 2 * t)
      setView({
        yaw: view.yaw + turn * k,
        pitch: view.pitch + (next.pitch - view.pitch) * k,
        interior: view.interior + (next.interior - view.interior) * k,
        zoom: view.zoom ** (1 - k), x: view.x * (1 - k), y: view.y * (1 - k),
      })
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const zoomBy = useCallback((factor: number) => {
    cancelAnimationFrame(frame.current)
    setView(v => {
      const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(v), v.zoom * factor))
      const ratio = v.zoom > 1 ? Math.max(0, zoom - 1) / (v.zoom - 1) : 0
      return { ...v, zoom, x: v.x * ratio, y: v.y * ratio }
    })
  }, [])

  useEffect(() => {
    const el = plot.current!
    function wheel(e: WheelEvent) {
      e.preventDefault()
      zoomBy(wheelFactor(e, el.clientHeight))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      cancelAnimationFrame(frame.current)
      el.removeEventListener('wheel', wheel)
    }
  }, [zoomBy])

  function startDrag(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return
    cancelAnimationFrame(frame.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: view, pan: e.shiftKey || e.button === 2 }
  }

  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    const { start } = d
    if (d.pan) {
      const edge = Math.max(0, start.zoom - 1) * .5
      const clamp = (n: number) => Math.max(-edge, Math.min(edge, n))
      const x = clamp(start.x + dx / e.currentTarget.clientWidth)
      const y = clamp(start.y + dy / e.currentTarget.clientHeight)
      setView({ ...start, x, y })
    } else {
      const pitch = Math.max(minPitch, Math.min(Math.PI / 2, start.pitch + dy * turnSpeed))
      setView({ ...start, yaw: start.yaw + dx * turnSpeed, pitch })
    }
  }

  return {
    plot, view, orient, zoomBy, minZoom: minZoom(view), reset: () => orient(initial),
    events: {
      onPointerDown: startDrag, onPointerMove: move,
      onLostPointerCapture: () => { drag.current = null },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  }
}
