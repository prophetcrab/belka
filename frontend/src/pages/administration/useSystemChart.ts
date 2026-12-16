import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { useElementSize } from '../../hooks/useElementSize'
import type { System } from '../regionEditor/system/layout'
import { oblique, systemChart, type SystemChart } from './systemChart'
import { useOrbitView } from './useDistrictOrbit'

export type Overlay = {
  target?: SVGGElement | null
  track?: SVGCircleElement | null
  corona?: HTMLElement | null
  name?: SVGTextElement | null
  leader?: SVGPathElement | null
  labelOffset?: string
}

// 仅移动标注和轨迹，不让整个面板及 WebGL 场景逐帧重新渲染。
function moveOverlay(item: Overlay, { x, y, angle, label, radius }: SystemChart['entries'][number]) {
  item.target?.setAttribute('transform', `translate(${x} ${y})`)
  item.track?.setAttribute('transform', `rotate(${angle * 180 / Math.PI})`)
  if (item.corona) item.corona.style.transform = `translate(${x}px, ${y}px)`
  if (!item.name || !item.leader) return
  const dx = label ? label.x - x : 0, dy = label ? label.y - y : 0
  // 名称随父节点移动，只有避让方向或缩放改变时才更新文字。
  const offset = label ? `translate(${dx.toFixed(2)} ${dy.toFixed(2)})` : ''
  if (item.labelOffset === offset) return
  item.labelOffset = offset
  item.name.toggleAttribute('data-hidden', !label)
  item.name.setAttribute('transform', offset)
  const sign = Math.sign(dx)
  item.leader.setAttribute('d', label && dx ? `M${sign * radius} 0L${dx - sign * label.w} ${dy}` : '')
}

// 全景和卫星图共用同一个时钟。暂停、缩放和切换视角只重投影，不重置公转进度。
export function useSystemChart(system: System, selected: string, labels: boolean) {
  const orbit = useOrbitView(oblique, .21)
  const { view, plot } = orbit
  const size = useElementSize(plot)
  const overlays = useMemo<Record<string, Overlay>>(() => Object.fromEntries(system.bodies.map(b => [b.id, {}])), [system])
  const layout = useCallback((elapsed: number) => systemChart(system, view, size.width, size.height, selected, labels, elapsed),
    [system, view, size, selected, labels])
  const frame = useMemo(() => layout(0), [layout])
  const elapsed = useRef(0)
  const project = useCallback((delta: number) => {
    elapsed.current += delta
    const next = elapsed.current === 0 ? frame : layout(elapsed.current)
    for (const entry of next.entries) moveOverlay(overlays[entry.body.id], entry)
    return next
  }, [layout, frame, overlays])
  useLayoutEffect(() => { project(0) }, [project])
  return { orbit, overlays, frame, project }
}
