import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { FORTRESS_WORLD, ROYAL_ORBIT, ROYAL_WORLD } from '../../../data/worldOptions'
import { useElementSize } from '../../../hooks/useElementSize'
import { structures } from './appearance'
import { beltRocks } from './belts'
import { minPixels, systemPositions, type BeltBody, type Body, type SelectBody, type System } from './layout'

type Props = { system: System; selected?: Body; select: SelectBody; labels: boolean }
const size = 600

// 按当前缩放级别为天体与带区名称预留位置，优先放在天体下方。
function planLabels(system: System, positions: ReturnType<typeof systemPositions>, scale: number,
  zoom: number, unit: number, labels: boolean, active?: string) {
  const taken: { x: number; y: number; w: number; h: number }[] = []
  const offsets = new Map<string, { x: number; y: number }>()
  const local = system.bodies[0]?.kind === 'planet'
  const candidates = []
  for (const body of system.bodies) {
    const w = 8 * body.name.length + 3
    if (body.belt) {
      const orbit = body.orbit * scale * zoom
      taken.push({ x: -orbit * .86, y: -orbit * .51 - 5, w, h: 10 })
      continue
    }
    const pos = positions.get(body.id)!
    const x = pos.x * scale * zoom, y = pos.z * scale * zoom
    const r = Math.max(minPixels(body) * unit, body.radius * scale * zoom)
    taken.push({ x, y, w: r, h: r })
    if (body.type === ROYAL_ORBIT) continue
    if (body.id === active || labels && (body.kind !== 'moon' || zoom > 1.6 || local && body.showName)) {
      candidates.push({ id: body.id, x, y, r, w })
    }
  }
  for (const { id, x, y, r, w } of candidates) {
    const side = (r + w + 5) * Math.sign(x || 1)
    const options = [[0, r + 16], [0, -r - 16], [side, 0], [-side, 0], [side, r + 12], [side, -r - 12]]
    const [dx, dy] = options.find(([a, b]) => !taken.some(box =>
      Math.abs(x + a - box.x) < w + box.w && Math.abs(y + b - box.y) < 10 + box.h)) ?? options[0]
    taken.push({ x: x + dx, y: y + dy, w, h: 10 })
    offsets.set(id, { x: dx / zoom, y: (dy + 5) / zoom })
  }
  return offsets
}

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
  const { width, height } = useElementSize(chart, { width: size, height: size })
  const unit = size / Math.min(width, height)
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
  const positions = useMemo(() => systemPositions(system, 0), [system])
  const scale = 252 / system.extent
  const names = useMemo(() => planLabels(system, positions, scale, view.zoom, unit, labels, selected?.id),
    [system, positions, scale, view.zoom, unit, labels, selected?.id])
  const x = view.x + size / 2, y = view.y + size / 2
  useEffect(() => {
    const el = chart.current!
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
    return () => el.removeEventListener('wheel', wheel)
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
        const r = Math.max(minPixels(body) * unit / view.zoom, body.radius * scale)
        const star = body.kind === 'star'
        const ring = body.type === '气态' || body.type === 'BH'
        const id = 'sys-' + body.id
        const tint = body.type === 'BH' ? '#ffad69' : body.tint
        const active = selected?.id === body.id
        if (body.type === ROYAL_ORBIT) return <g key={id} transform={'translate(' + pos.x * scale + ' ' + pos.z * scale + ')'}
          className="sys-object" onPointerDown={e => e.stopPropagation()} onClick={() => select(body)}>
          <title>{body.name}</title>
          <g transform={'scale(' + r / 100 + ')'} fill="none">
            {[61, 94].map(radius => <g key={radius}>
              <circle r={radius} stroke="transparent" strokeWidth="24" />
              <circle r={radius} stroke="#e9b770" strokeWidth="8" />
              <circle r={radius} stroke="#0a4264" strokeWidth="5" />
              <circle r={radius} stroke="#affbff" strokeWidth="3" strokeDasharray="12 3" />
              <circle r={radius} pathLength="12" stroke="#fff0b8" strokeWidth="14" strokeDasharray=".16 .84" />
            </g>)}
            <path d="M0 -100 L13 -78 0 -56 -13 -78Z" fill="#50f2ff" stroke="#fff4ca" strokeWidth="3" />
          </g>
          {active && <circle r={r + 5} fill="none" stroke="#92f6ff" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          {active && <text y={-r - 12 / view.zoom} textAnchor="middle" fontSize={14 / view.zoom} fill="#93edff"
            paintOrder="stroke" stroke="#031221" strokeWidth={4 / view.zoom}>{body.name}</text>}
        </g>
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
          {body.type === ROYAL_WORLD && <g transform={'scale(' + r / 10 + ')'} stroke="#ffeba6" fill="#183b5b">
            <circle r="8" /><path d="M-7 -3 L-4 4 H4 L7 -3 3 0 0 -6 -3 0Z" fill="#fff1cd" />
          </g>}
          {body.type === FORTRESS_WORLD && <g transform={'scale(' + r / 10 + ')'}>
            <circle r="9.5" fill="#1a283b" />
            <path d="M0 -8 3 -4 8 -2 5 2 5 7 0 5 -5 7 -5 2 -8 -2 -3 -4Z" fill="#844427" stroke="#ffcc7a" strokeWidth="1.6" />
            <circle r="2.3" fill="#ffedba" />
          </g>}
          {ring && <ellipse rx={r * 1.66} ry={r * .5} fill="none" transform="rotate(-23)" stroke={tint} strokeWidth={r * .18} opacity=".79" />}
          {active && <circle r={r + 6} fill="none" stroke="#92f6ff" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          {names.has(body.id) &&
            <text {...names.get(body.id)} fontSize={14 / view.zoom} textAnchor="middle" fill={active ? '#93edff' : '#e4f0ff'}
              paintOrder="stroke" stroke="#031221" strokeWidth={4 / view.zoom}>{body.name}</text>}
        </g>
      })}
    </g>
  </svg>
}
