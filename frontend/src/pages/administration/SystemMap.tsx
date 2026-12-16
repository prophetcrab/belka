import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { STAR_LABELS } from '../../data/worldOptions'
import type { World } from '../../types/map'
import { Icon } from '../regionEditor/EditorIcon'
import { beltPosition, bodyTypeLabel, diameterLabel } from '../regionEditor/system/appearance'
import type { Body } from '../regionEditor/system/layout'
import { bodyInfo, chartSystem, oblique, overhead, type SystemChart } from './systemChart'
import { useSystemChart, type Overlay } from './useSystemChart'
import MapControls from './MapControls'
import './systemMap.css'

const SystemBodies = lazy(() => import('./SystemBodies'))

type Props = { world: World; district: string; back: () => void }

function bodyLabel(body: Body) {
  if (body.kind === 'star') return STAR_LABELS[body.type] || body.type
  if (body.belt) return body.type + '小行星带'
  return body.structure || bodyTypeLabel(body.type, body.cityType)
}

function Tracks({ frame, active, overlays }: { frame: SystemChart; active: string; overlays: Record<string, Overlay> }) {
  return <svg className="stellar-tracks" aria-hidden="true">
    <g transform={`translate(${frame.cx} ${frame.cy}) scale(1 ${frame.tilt})`}>
      {frame.entries.map(({ body, orbit, radius }) => {
        if (!orbit || body.kind === 'star' && body.index) return null
        const current = body.id === active
        return <g key={body.id} data-active={current}>
          {body.belt
            ? <circle r={orbit} stroke={body.tint} opacity={current ? .25 : .08} strokeWidth={radius * 2} />
            : <>
              <circle className="stellar-track" r={orbit} vectorEffect="non-scaling-stroke" />
              <circle className="stellar-trail" ref={node => { overlays[body.id].track = node }}
                r={orbit} pathLength="360" strokeDasharray="31 329"
                strokeDashoffset="31" vectorEffect="non-scaling-stroke" />
            </>}
        </g>
      })}
    </g>
  </svg>
}

function Reading({ body, world, explore }: { body: Body; world: World; explore?: (parent: number) => void }) {
  const info = bodyInfo(world, body)
  const order = body.kind === 'planet' ? '第 ' + (body.index + 1) + ' 轨道' : body.kind === 'moon' ? '卫星' : ''
  const count = body.kind === 'planet' ? world.planets[body.index].satellites.length : 0
  return <div className="stellar-reading" aria-live="polite">
    <div>
      <strong>{body.name}</strong>
      <small>{[order, bodyLabel(body), info?.diameter && '直径 ' + diameterLabel(info.diameter),
        info && 'population' in info && info.population && (info.population === '0' ? '无人' : '人口 ' + info.population),
        body.belt && beltPosition(body.belt.after)].filter(Boolean).join(' · ')}</small>
    </div>
    {explore && count > 0 && <button onClick={() => explore(body.index)}>卫星系统 · {count}<Icon name="right" /></button>}
  </div>
}

export default function SystemMap({ world, district, back }: Props) {
  const [parent, setParent] = useState<number | null>(null)
  const [selected, setSelected] = useState('')
  const [labels, setLabels] = useState(true)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [menu, setMenu] = useState(false)
  const system = useMemo(() => chartSystem(world, parent), [world, parent])
  const current = system.bodies.find(b => b.id === selected)
  const { orbit, overlays, frame, project } = useSystemChart(system, selected, labels)
  const { view, plot } = orbit
  const { cx, cy, entries, width, height } = frame
  // 带区和同心星环先绘制，避免投影重叠时挡住实体天体的点击。
  const targets = entries.filter(e => e.body.belt || e.rings).concat(entries.filter(e => !e.body.belt && !e.rings))
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const opener = document.activeElement
    close.current?.focus({ preventScroll: true })
    return () => { if (opener instanceof HTMLElement) opener.focus({ preventScroll: true }) }
  }, [])
  function explore(index: number | null) {
    setParent(index)
    setSelected('')
    setMenu(false)
    orbit.reset()
  }
  function choose(body: Body) {
    setSelected(body.id === selected ? '' : body.id)
    setMenu(false)
  }

  return <section className="stellar-map" aria-label={world.name + ' · 星系图'} data-playing={playing}>
    <div className="stellar-field">
      {entries.filter(e => e.body.kind === 'star').map(({ body, radius }) =>
        <i key={body.id} className="stellar-corona" ref={node => { overlays[body.id].corona = node }}
          style={{ width: radius * 14, color: body.tint }} />)}
      <Tracks frame={frame} active={selected} overlays={overlays} />
      {!!width && !!height && <Suspense fallback={null}>
        <SystemBodies frame={frame} view={view} playing={playing} project={project} />
      </Suspense>}
      <svg className="stellar-picker" ref={plot} {...orbit.events} aria-label="星系轨道"
        onPointerDown={event => { setMenu(false); orbit.events.onPointerDown(event) }}>
        {targets.map(({ body, x, y, radius, orbit: r, rings }) => {
          const active = body.id === selected
          const hit = Math.max(12, radius + 4)
          const item = overlays[body.id]
          return <g key={body.id} role="button" tabIndex={0} aria-pressed={active} aria-label={body.name}
            ref={node => { item.target = node }}
            className="stellar-object" data-belt={!!body.belt} style={{ '--tint': body.tint } as CSSProperties}
            onPointerDown={e => { if (e.button === 0 && !e.shiftKey) e.stopPropagation() }} onClick={() => choose(body)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(body) }
            }}>
            <title>{body.name + ' · ' + bodyLabel(body)}</title>
            {rings ? <>
              {[rings.inner, rings.outer].map(ring => <ellipse key={ring} rx={ring} ry={ring * frame.tilt}
                stroke="transparent" strokeWidth={Math.max(10, radius * .1)} fill="none" />)}
              <circle cy={rings.heartY - y} r={radius * .14} fill="transparent" />
              <ellipse className="stellar-reticle" rx={hit} ry={hit * frame.tilt}
                pathLength="100" strokeDasharray="8 17" />
            </> : <>
              {body.belt
                ? <ellipse cx={cx - x} cy={cy - y} rx={r} ry={r * frame.tilt} stroke="transparent" strokeWidth={Math.max(9, radius * 2)} fill="none" />
                : <circle r={hit} fill="transparent" />}
              <circle className="stellar-reticle" r={hit + 2} pathLength="100" strokeDasharray="10 15" />
            </>}
            <path ref={node => { item.leader = node }} className="stellar-leader" />
            <text ref={node => { item.name = node }} textAnchor="middle" dominantBaseline="central">
              {body.name.length > 12 ? body.name.slice(0, 11) + '…' : body.name}
            </text>
          </g>
        })}
      </svg>
      <div className="stellar-heading">
        <button ref={close} onClick={parent === null ? back : () => explore(null)}>
          <Icon name="back" />{parent === null ? district : world.name}
        </button>
        <h3>{parent === null ? world.name : system.bodies[0].name}</h3>
        <p>{parent === null
          ? [world.stars.length + ' 恒星', world.planets.length + ' 行星', !!world.belts.length && world.belts.length + ' 小行星带'].filter(Boolean).join('　')
          : '卫星与设施　' + (entries.length - 1)}</p>
      </div>
      <div className="atlas-angles stellar-switch" role="group" aria-label="星系视角">
        <button aria-pressed={view.pitch === oblique.pitch} onClick={orbit.reset}>斜视</button>
        <button aria-pressed={view.pitch === overhead.pitch} onClick={() => orbit.orient(overhead)}>俯视</button>
        <button aria-label="天体名称" title="天体名称" aria-pressed={labels}
          onClick={() => setLabels(!labels)}><Icon name="label" /></button>
      </div>
      {!entries.length && <p className="atlas-message">该星系暂未录入天体</p>}
      {current && <Reading world={world} body={current} explore={parent === null ? explore : undefined} />}
      {menu && <div className="stellar-index" aria-label="天体目录">
        {system.bodies.map(body => <button key={body.id} aria-pressed={body.id === selected} onClick={() => {
          choose(body)
          if (view.zoom > 1) orbit.reset()
        }}>
          <i style={{ color: body.tint }} />{body.name}<small>{bodyLabel(body)}</small>
        </button>)}
      </div>}
    </div>
    <div className="atlas-readout">
      <button className="atlas-enter" onClick={() => setMenu(!menu)} aria-expanded={menu}>
        <Icon name="layers" />天体目录
      </button>
      <button className="atlas-enter stellar-play" onClick={() => setPlaying(!playing)}
        aria-label={playing ? '暂停天体运动' : '继续天体运动'} title={playing ? '暂停公转与自转' : '继续公转与自转'}>
        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d={playing ? 'M3 2h3v12H3zM10 2h3v12h-3z' : 'M3 1l11 7L3 15z'} />
        </svg>
        <span>{playing ? '暂停' : '继续'}</span>
      </button>
      <span>轨道示意</span>
      <small>拖动旋转　滚轮缩放　{view.zoom > 1 ? '右键平移' : '点击天体查看资料'}</small>
      <MapControls zoom={view.zoom} zoomBy={orbit.zoomBy} reset={orbit.reset} />
    </div>
  </section>
}
