import { memo, useMemo } from 'react'
import { LIGHT_YEARS_PER_UNIT, randomStream } from '../../galaxy/starField'
import type { StarRegion } from '../../types/map'
import { labelPoint, sectorBorders } from './mapGeometry'
import type { useChart } from './useChart'
import type { DistrictCell } from './useDistrictPlan'

type Chart = ReturnType<typeof useChart>
type SectorChart = Pick<Chart, 'x' | 'y' | 'scale' | 'width' | 'height' | 'detail' | 'moving' | 'overviewZoom'>
type Hover = (index: number | null) => void

// 仅对光心的轨迹做两轮切角，边界本身仍用原始坐标绘制。
function lightTrack(points: number[][]) {
  let track = points
  for (let pass = 0; pass < 2; pass++) {
    track = track.flatMap(([x, y], i) => {
      const [u, v] = track[(i + 1) % track.length]
      return [[.75 * x + .25 * u, .75 * y + .25 * v], [.25 * x + .75 * u, .25 * y + .75 * v]]
    })
  }
  const loop = [...track, track[0]]
  const length = track.reduce((sum, [x, y], i) =>
    sum + Math.hypot(x - loop[i + 1][0], y - loop[i + 1][1]), 0)
  return { points: points.join(' '), positions: loop.join(';'), duration: 6 + length * 1.12 }
}

export function BorderLights({ chart, regions, active }: {
  chart: SectorChart; regions: StarRegion[]; active: number | null
}) {
  const { x, y, scale, detail } = chart
  const tracks = useMemo(() => regions.map(r => lightTrack(r.controlPoints)), [regions])
  const radius = Math.min(1.35, Math.max(.6, 96 / scale))
  return (
    <g className="atlas-light" transform={`translate(${x} ${y}) scale(${scale})`} fill="none"
      strokeLinejoin="round" aria-hidden="true" pointerEvents="none">
      {tracks.map(({ points, positions, duration }, i) => {
        if (detail === 1 && i !== active) return null
        const id = 'atlas-flow-' + i
        return (
          <g key={regions[i].id} opacity={i === active ? 1 : .8 * (1 - detail)}>
            <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={radius}>
              <stop stopColor="#caffff" stopOpacity=".95" />
              <stop offset=".22" stopColor="#87f6ff" stopOpacity=".8" />
              <stop offset=".5" stopColor="#4be1ff" stopOpacity=".39" />
              <stop offset=".78" stopColor="#38cdff" stopOpacity=".09" />
              <stop offset="1" stopColor="#38cdff" stopOpacity="0" />
              <animateTransform attributeName="gradientTransform" type="translate" calcMode="paced"
                values={positions} dur={duration + 's'} begin={-(i * 5.7) + 's'} repeatCount="indefinite" />
            </radialGradient>
            <g stroke={`url(#${id})`} style={{ animationDelay: -(i * 1.3) + 's' }}>
              <polygon points={points} strokeWidth={10 / scale} strokeOpacity=".08" />
              <polygon points={points} strokeWidth={5 / scale} strokeOpacity=".23" />
              <polygon points={points} strokeWidth={2 / scale} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

function ruler(scale: number) {
  const target = 95 * LIGHT_YEARS_PER_UNIT / scale
  const unit = 10 ** Math.floor(Math.log10(target))
  const years = unit * (target >= 5 * unit ? 5 : target >= 2 * unit ? 2 : 1)
  return { years, pixels: years * scale / LIGHT_YEARS_PER_UNIT }
}

export function Scale({ scale }: { scale: number }) {
  const { years, pixels } = ruler(scale)
  return (
    <div className="atlas-scale">
      {years >= 10000 ? years / 10000 + ' 万' : years.toLocaleString('zh-CN') + ' '}光年
      <div style={{ width: pixels }} />
    </div>
  )
}

const random = randomStream(34)
const stars = Array.from({ length: 126 }, (_, i) => (
  <circle key={i} cx={random() * 360} cy={random() * 280} r={.28 + random() ** 4}
    opacity={.18 + random() * .68} />
))

export function Grid({ chart: { x, y, scale, width, height, detail } }: { chart: SectorChart }) {
  const { pixels } = ruler(scale)
  const step = 50000 * scale / LIGHT_YEARS_PER_UNIT
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <pattern id="atlas-stars" width="360" height="280" patternUnits="userSpaceOnUse" fill="#c2efff">{stars}</pattern>
        <pattern id="atlas-grid" x={x} y={y} width={pixels} height={pixels} patternUnits="userSpaceOnUse">
          <path d={`M0 ${pixels}V0H${pixels}`} fill="none" stroke="#72c7ee" strokeOpacity=".22" />
          <path d={`M${pixels / 2 - 2} ${pixels / 2}h4m-2 -2v4`} stroke="#a9e6ff" strokeOpacity=".22" />
        </pattern>
        <radialGradient id="atlas-core">
          <stop stopColor="#adf4ff" stopOpacity=".35" />
          <stop offset=".16" stopColor="#5fbcff" stopOpacity=".2" />
          <stop offset="1" stopColor="#389aad" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={width} height={height} fill="url(#atlas-stars)" />
      <rect width={width} height={height} fill="url(#atlas-grid)" opacity={1 - 3 * detail * (1 - detail)} />
      <circle cx={x} cy={y} r={step * 1.6} fill="url(#atlas-core)" />
      <g fill="none" stroke="#95e6ff" strokeWidth=".8">
        {[1, 2, 3, 4, 5].map(i => (
          <circle key={i} cx={x} cy={y} r={i * step} strokeOpacity=".19" strokeDasharray={i % 2 ? '3 6' : undefined} />
        ))}
        <circle cx={x} cy={y} r={3 * step} strokeOpacity=".23" strokeWidth="5"
          strokeDasharray={'1 ' + Math.max(2, Math.PI * step / 30 - 1)} />
      </g>
    </g>
  )
}

export function Sectors({ chart, regions, open, hover, current, compact }: {
  chart: SectorChart; regions: StarRegion[]; open: (id: string) => void; hover: Hover; current: number | null
  compact?: boolean
}) {
  const { x, y, scale } = chart
  const { anchors, paths, borders } = useMemo(() => {
    const outlines = regions.map(r => r.controlPoints)
    return {
      anchors: outlines.map(labelPoint),
      paths: outlines.map(points => points.join(' ')),
      borders: sectorBorders(outlines),
    }
  }, [regions])
  const font = Math.max(11, Math.min(19, scale * .35))
  const transform = `translate(${x} ${y}) scale(${scale})`
  return (
    <>
      <defs>
        {regions.map((r, i) => (
          <linearGradient key={r.id} id={'territory-' + i} x1="0" y1="0" x2=".38" y2="1">
            <stop stopColor={r.edgeColor} stopOpacity=".55" />
            <stop offset=".58" stopColor={r.color} stopOpacity=".28" />
            <stop offset="1" stopColor={r.edgeColor} stopOpacity=".38" />
          </linearGradient>
        ))}
        <filter id="atlas-halo" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <g transform={transform}>
        {regions.map((region, i) => (
          <polygon key={region.id} className="atlas-sector" tabIndex={chart.moving ? -1 : 0} role="button" aria-label={region.name}
            points={paths[i]} fill={'url(#territory-' + i + ')'} onClick={() => open(region.id)}
            onPointerEnter={() => hover(i)} onPointerLeave={() => hover(null)}
            onFocus={() => hover(i)} onBlur={() => hover(null)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(region.id) }
            }} />
        ))}
      </g>
      <g className="atlas-borders" pointerEvents="none" aria-hidden="true">
        {chart.overviewZoom < 2 && chart.detail < .45 && (
          <g filter="url(#atlas-halo)" opacity={Math.min(1 - chart.detail / .45, (2 - chart.overviewZoom) * 2)}>
            <path transform={transform} d={borders.outer} stroke="#28ceff" strokeOpacity=".7" strokeWidth="6" />
            <path transform={transform} d={borders.inner} stroke="#5aaeff" strokeOpacity=".42" strokeWidth="4" />
          </g>
        )}
        <path transform={transform} d={borders.outer} stroke="#87ecff" strokeWidth="1.65" />
        <path transform={transform} d={borders.inner} stroke="#addef9" strokeOpacity=".78" strokeWidth="1" />
        {current !== null && <polygon transform={transform} points={paths[current]}
          stroke="#ecffff" strokeWidth="2" fill="#a8f1ff" fillOpacity=".18" />}
      </g>
      <g className="atlas-label atlas-names" aria-hidden="true" opacity={Math.max(0, 1 - chart.detail * 3)}>
        {anchors.map((point, i) => (
          <g key={regions[i].id} transform={`translate(${x + point.x * scale} ${y + point.y * scale})`}
            data-active={i === current || undefined} onClick={() => open(regions[i].id)}
            onPointerEnter={() => hover(i)} onPointerLeave={() => hover(null)}>
            {scale > 32 && (
              <g className="atlas-beacon" transform={`translate(0 ${-font * .5 - 9})`}>
                {i === current && <circle className="atlas-pulse" r="5.5" fill="none" stroke="#93f6ff" />}
                <circle r="5.5" fill="#041c34" stroke={regions[i].edgeColor} />
                <circle r="2.5" fill="#eaffff" />
              </g>
            )}
            <text fontSize={font} dy=".35em">{compact && scale < 23 ? regions[i].name.replace(/星区$/, '') : regions[i].name}</text>
          </g>
        ))}
      </g>
    </>
  )
}

const CellShapes = memo(function CellShapes({ paths, hover, select }: {
  paths: string[]; hover: Hover; select: (index: number) => void
}) {
  return paths.map((points, i) => (
    <polygon key={i} className="atlas-cell" points={points} vectorEffect="non-scaling-stroke"
      fillOpacity={.05 + ((i * 37) % 17) / 105}
      onPointerEnter={() => hover(i)} onPointerLeave={() => hover(null)} onClick={() => select(i)} />
  ))
})

// 按可用空间标注，优先显示选中项、首府和已命名的航区。
function labelsFor(cells: DistrictCell[], chart: Chart, current: number | null, select: (i: number) => void, hover: Hover) {
  const { width, height, x, y, scale, localZoom } = chart
  const placed: { x: number; y: number; radius: number }[] = []
  const labels = cells.map((cell, i) => {
    const { named } = cell
    const active = current === i
    const text = active || named ? cell.name : cell.code
    const size = active ? 15 : named ? 13 : 11
    return { i, named, active, text, size, x: x + cell.x * scale, y: y + cell.y * scale,
      priority: active && named ? 4 : cell.record?.capital ? 3 : named ? 2 : active ? 1 : 0 }
  }).sort((a, b) => b.priority - a.priority)
  return labels.map(label => {
    const { i, named, active, text, size, x, y } = label
    if (x < 0 || x > width || y < chart.top || y > height) return null
    const radius = text.length * size * (named || active ? .53 : .34) + 5
    if (placed.some(p => Math.abs(p.x - x) < radius + p.radius && Math.abs(p.y - y) < size + 10)) return null
    const overScale = y > height - 62 && x - radius < 126
    const show = !overScale && (active || named || localZoom >= 1.6) &&
      x > radius && x + radius < width && y > chart.top + size && y < height - size
    if (!show) return <circle key={i} cx={x} cy={y} r={named ? 1.9 : 1} fill={named ? '#ffe4a4' : '#b1f2ff99'} />
    placed.push({ x, y, radius })
    return <text key={i} x={x} y={y} dy=".35em" fontSize={size}
      pointerEvents={named && !chart.moving ? 'bounding-box' : 'none'} cursor="pointer"
      onPointerEnter={() => hover(i)} onPointerLeave={() => hover(null)} onClick={() => select(i)}
      fill={active ? '#fff' : named ? '#ffe7b3' : '#d2edff'}>{text}</text>
  })
}

export function Districts({ chart, region, cells, current, hover, select }: {
  chart: Chart; region: StarRegion; cells: DistrictCell[]; current: number | null; hover: Hover; select: (index: number) => void
}) {
  const { x, y, scale } = chart
  const edge = region.controlPoints.join(' ')
  const paths = useMemo(() => cells.map(c => c.polygon.join(' ')), [cells])
  return (
    <>
      <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
        <defs>
          <clipPath id="district-outline"><polygon points={edge} /></clipPath>
          <linearGradient id="district-fill" x2=".7" y2="1">
            <stop stopColor={region.edgeColor} stopOpacity=".31" />
            <stop offset=".55" stopColor="#08658b" stopOpacity=".2" />
            <stop offset="1" stopColor="#3588d7" stopOpacity=".34" />
          </linearGradient>
        </defs>
        <polygon points={edge} fill="url(#district-fill)" />
        <g clipPath="url(#district-outline)" fill="#71dfff" stroke="#b5eaff" strokeOpacity=".55"
          opacity={Math.max(0, (chart.detail - .3) / .7)} className={cells.length ? 'atlas-mesh' : undefined}>
          <CellShapes paths={paths} hover={hover} select={select} />
          {current !== null && paths[current] && (
            <polygon points={paths[current]} pointerEvents="none" vectorEffect="non-scaling-stroke"
              fill="#ffbf59" fillOpacity=".46" stroke="#ffeaac" strokeWidth="1.8" strokeOpacity="1" />
          )}
        </g>
        <g className="atlas-borders" pointerEvents="none">
          <polygon points={edge} stroke="#50dfff" strokeOpacity=".18" strokeWidth="6" />
          <polygon points={edge} stroke="#a0f6ff" strokeWidth="1.5" />
        </g>
      </g>
      {chart.detail > .72 && (
        <g className="atlas-label" opacity={(chart.detail - .72) / .28} pointerEvents="none" aria-hidden="true">
          {labelsFor(cells, chart, current, select, hover)}
        </g>
      )}
    </>
  )
}
