import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { structures } from './appearance'
import { beltRocks } from './belts'
import { minRadiusPx, systemPositions, type BeltBody, type Body, type SelectBody, type System } from './layout'

type Props = { system: System; selected?: Body; select: SelectBody; labels: boolean }
const size = 600

function PlanBelt({ body, scale, active, labels, select, zoom }: {
  body: BeltBody; scale: number; active: boolean; labels: boolean; select: SelectBody; zoom: number
}) {
  const { index, orbit, radius, tint, belt } = body
  const paths = useMemo(() => {
    const groups = new Map<string, string>()
    for (const r of beltRocks(body)) {
      const key = r.color + (r.size > .045 ? 'L' : 'S')
      const point = 'M' + (r.x * scale).toFixed(2) + ',' + (r.z * scale).toFixed(2) + 'h.01'
      groups.set(key, (groups.get(key) ?? '') + point)
    }
    return Array.from(groups)
  }, [index, orbit, radius, belt, scale])
  return <g className="sys-object" onPointerDown={e => e.stopPropagation()} onClick={() => select(body)}>
    <title>{body.name}</title>
    <circle r={orbit * scale} fill="none" stroke={tint} strokeOpacity={active ? .14 : .035}
      strokeWidth={radius * scale * 2} />
    {paths.map(([key, path]) => <path key={key} d={path} stroke={key.slice(0, -1)}
      strokeWidth={key.endsWith('L') ? 2.2 : 1.1} strokeLinecap="round" opacity=".85" pointerEvents="none" />)}
    {active && [-1, 1].map(side => <circle key={side} r={(orbit + radius * side) * scale}
      fill="none" stroke={tint} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />)}
    {(labels || active) && <text x={-orbit * scale * .86} y={-orbit * scale * .51} fill={tint}
      textAnchor="middle" paintOrder="stroke" stroke="#061421" strokeWidth={5 / zoom} fontSize={14 / zoom}>{body.name}</text>}
  </g>
}

export default function SystemPlan({ system, selected, select, labels }: Props) {
  const chart = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null)
  const [unit, setUnit] = useState(1)
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
  const positions = useMemo(() => systemPositions(system, 0), [system])
  const scale = 252 / system.extent
  const x = view.x + size / 2, y = view.y + size / 2
  useEffect(() => {
    const el = chart.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setUnit(size / Math.min(width, height))
    })
    observer.observe(el)
    function wheel(event: WheelEvent) {
      event.preventDefault()
      const box = el.getBoundingClientRect()
      const k = size / Math.min(box.width, box.height)
      const px = (event.clientX - box.left - box.width / 2) * k
      const py = (event.clientY - box.top - box.height / 2) * k
      setView(prev => {
        const zoom = Math.min(20, Math.max(.5, prev.zoom * (event.deltaY > 0 ? .87 : 1.15)))
        return { zoom, x: px + (prev.x - px) * zoom / prev.zoom, y: py + (prev.y - py) * zoom / prev.zoom }
      })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { observer.disconnect(); el.removeEventListener('wheel', wheel) }
  }, [])

  function move(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return
    const el = event.currentTarget
    const k = size / Math.min(el.clientWidth, el.clientHeight)
    const { x, y, dx, dy } = drag.current
    setView(v => ({ ...v, x: dx + (event.clientX - x) * k, y: dy + (event.clientY - y) * k }))
  }

  return <svg ref={chart} viewBox="0 0 600 600" className="sys-plan" aria-label="2D 星系平面图"
    onPointerDown={event => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, dx: view.x, dy: view.y }
    }} onPointerMove={move} onLostPointerCapture={() => { drag.current = null }}>
    <g transform={'translate(' + x + ' ' + y + ') scale(' + view.zoom + ')'}>
      {system.bodies.map(body => {
        if (body.belt) return <PlanBelt key={body.id} body={body} scale={scale} active={body.id === selected?.id}
          labels={labels} select={select} zoom={view.zoom} />
        if (!body.orbit || body.kind === 'star' && body.index) return null
        const parent = positions.get('p' + body.parent)
        return <circle key={body.id} cx={(parent?.x ?? 0) * scale} cy={(parent?.z ?? 0) * scale}
          r={body.orbit * scale} fill="none" stroke={body.id === selected?.id ? '#79e6fac9' : '#81b2d559'}
          strokeDasharray={body.kind === 'moon' ? '3 4' : undefined} vectorEffect="non-scaling-stroke" />
      })}
      {system.bodies.map(body => {
        if (body.belt) return null
        const pos = positions.get(body.id)!
        const r = Math.max(minRadiusPx[body.kind] * unit / view.zoom, body.radius * scale)
        const star = body.kind === 'star'
        const ring = body.type === '气态' || body.type === 'BH'
        const id = 'sys-' + body.id
        const tint = body.type === 'BH' ? '#ffad69' : body.tint
        const active = selected?.id === body.id
        return <g key={id} transform={'translate(' + pos.x * scale + ' ' + pos.z * scale + ')'}
          className="sys-object" onPointerDown={e => e.stopPropagation()} onClick={() => select(body)}>
          <title>{body.name}</title>
          <defs>
            <radialGradient id={id + '-halo'}>
              <stop stopColor={tint} stopOpacity=".72" />
              <stop offset=".46" stopColor={tint} stopOpacity=".14" />
              <stop offset="1" stopColor={tint} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id} cx={star ? '.45' : '.25'} cy=".28" r=".8">
              <stop stopColor={star ? '#fffde6' : '#d2eeff'} />
              <stop offset=".53" stopColor={tint} />
              <stop offset="1" stopColor={star ? tint : '#061122'} />
            </radialGradient>
          </defs>
          <circle r={r * (star ? 2.5 : 1.6)} fill={'url(#' + id + '-halo)'} pointerEvents="none" />
          {body.structure
            ? <g transform={'scale(' + r / 11 + ') translate(-12 -12)'}>
              <circle cx="12" cy="12" r="11" fill="#08182e" stroke={tint} strokeWidth=".6" />
              <path d={structures[body.structure].icon} stroke={tint} strokeWidth="1.8" fill="none" />
            </g>
            : <circle r={r} fill={body.type === 'BH' ? '#03030b' : 'url(#' + id + ')'} stroke={tint} strokeWidth=".7" />}
          {ring && <ellipse rx={r * 1.66} ry={r * .5} fill="none" transform="rotate(-23)" stroke={tint} strokeWidth={r * .18} opacity=".79" />}
          {active && <circle r={r + 6} fill="none" stroke="#92f6ff" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          {(active || labels && (body.kind !== 'moon' || view.zoom > 1.6)) &&
            <text y={r + 22 / view.zoom} fontSize={14 / view.zoom} textAnchor="middle" fill={active ? '#93edff' : '#e4f0ff'}
              paintOrder="stroke" stroke="#031221" strokeWidth={4 / view.zoom}>{body.name}</text>}
        </g>
      })}
    </g>
  </svg>
}
