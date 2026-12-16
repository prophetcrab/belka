import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { districtCount } from '../../data/districts'
import type { StarRegion, World } from '../../types/map'
import DetailFrame, { type PanelProps } from '../detail/DetailFrame'
import { bounds } from './mapGeometry'
import { useChart, useFlight } from './useChart'
import { useDistrictPlan } from './useDistrictPlan'
import { BorderLights, Grid, Scale, Sectors, Districts } from './MapLayers'
import DistrictView from './DistrictView'
import DistrictSearch from './DistrictSearch'
import MapControls from './MapControls'
import GalaxyBackdrop from './GalaxyBackdrop'
import './administrativeMap.css'

function Chart({ regions, focus, detail, open, district, inspect, world, setWorld }: {
  regions: StarRegion[]
  focus?: StarRegion
  detail: boolean
  open: (id: string) => void
  district: number | null
  inspect: (index: number) => void
  world: World | null
  setWorld: (world: World | null) => void
}) {
  const region = detail ? focus : undefined
  const empire = useMemo(() => bounds(regions.flatMap(r => r.controlPoints)), [regions])
  const sectorBox = useMemo(() => focus ? bounds(focus.controlPoints) : empire, [focus, empire])
  const chart = useChart(empire, sectorBox, detail)
  const { cells, message } = useDistrictPlan(focus)
  const [hover, setHover] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const flight = useFlight(Number(district !== null))
  useLayoutEffect(() => {
    setHover(null)
    if (!detail && !flight.moving) setSelected(null)
  }, [detail, flight.moving])
  const progress = flight.time ** 2 * (3 - 2 * flight.time)
  const current = chart.moving ? null : detail ? selected ?? hover : hover
  const activeSector = (chart.moving || detail) && focus ? regions.indexOf(focus) : current
  const enter = useCallback((i: number) => {
    setSelected(i)
    setHover(null)
    inspect(i)
  }, [inspect])
  function locate(index: number | null) {
    setHover(null)
    setSelected(index)
    if (index === null) chart.reset()
    else chart.locate(cells[index])
  }
  const cell = region && current !== null ? cells[current] : undefined
  const sector = !region && current !== null ? regions[current] : undefined
  const total = regions.reduce((n, r) => n + districtCount(r.id), 0)
  const target = cells[district ?? selected ?? -1]
  const inSpace = district !== null || flight.moving
  const originX = target ? chart.x + chart.scale * target.x : chart.width / 2
  const originY = target ? chart.y + chart.scale * target.y : chart.height / 2
  const dx = (chart.width / 2 - originX) * progress
  const dy = (chart.height / 2 - originY) * progress

  return (
    <div className="atlas" style={{ '--space-progress': progress } as React.CSSProperties}>
      <div className="atlas-field" inert={inSpace} aria-hidden={inSpace} style={{ opacity: 1 - progress }}
        data-district={detail || undefined} data-zoomed={chart.zoom > 1 || undefined} data-moving={chart.moving || undefined}>
        <div className="atlas-window" style={inSpace ? {
          transformOrigin: originX + 'px ' + originY + 'px',
          transform: `translate(${dx}px, ${dy}px) scale(${1 + 2 * progress})`,
        } : undefined}>
          <GalaxyBackdrop chart={chart} />
          <svg ref={chart.svg} className="atlas-plot" aria-label={region ? region.name + '航区地图' : '贝尔卡帝国星区地图'}
            style={{ clipPath: 'inset(' + chart.top + 'px 0 0)' }}
            {...chart.events} onPointerLeave={() => setHover(null)}>
            <Grid chart={chart} />
            {chart.detail < 1 && (
              <g opacity={1 - chart.detail} aria-hidden={detail}>
                <Sectors chart={chart} regions={regions} open={open} hover={setHover}
                  current={activeSector} />
              </g>
            )}
            {focus && chart.detail > 0 && (
              <g opacity={Math.min(1, chart.detail * 1.5)}>
                <Districts chart={chart} region={focus} cells={cells} current={current} hover={setHover} select={enter} />
              </g>
            )}
            <BorderLights chart={chart} regions={regions} active={activeSector} />
          </svg>
        </div>
        <div className="atlas-caption" key={region?.id ?? 'empire'}>
          <div className="atlas-galaxy-name">
            <svg viewBox="0 0 28 20" width="26" height="19" fill="none" stroke="currentColor" aria-hidden="true">
              <ellipse cx="14" cy="10" rx="13" ry="5" transform="rotate(-23 14 10)" />
              <circle cx="14" cy="10" r="7.5" opacity=".6" />
              <circle cx="14" cy="10" r="1.5" fill="currentColor" />
            </svg>
            M34
          </div>
          <strong>{region?.name ?? '贝尔卡帝国'}</strong>
          {!region && <span>{regions.length} 星区 · {total.toLocaleString('zh-CN')} 航区</span>}
        </div>
        {region && cells.length > 0 && (
          <DistrictSearch cells={cells} selected={selected} locate={locate} />
        )}
        {region && !chart.moving && message && !cells.length && <p className="atlas-message" role="status">{message}</p>}
        <Scale scale={chart.scale} />
      </div>
      <div className="atlas-readout" inert={inSpace} aria-hidden={inSpace}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <circle cx="10" cy="10" r="6.5" />
          <path d="M10 0V5 M10 15V20 M0 10H5 M15 10H20" />
          <circle cx="10" cy="10" r="1.3" fill="currentColor" />
        </svg>
        {cell ? (
          <span>{cell.name}{cell.named && cell.code && ' · ' + cell.code}
            {cell.record?.capital && <span className="atlas-capital">首府 {cell.record.capital}</span>}</span>
        ) : sector ? (
          <span>{sector.name} · 点击进入航区地图</span>
        ) : (
          <span>{region ? (!chart.moving && message) || '点击航区进入立体地图' : '点击星区查看航区地图'}</span>
        )}
        {region && selected !== null && <button className="atlas-enter" onClick={() => enter(selected)}>立体地图</button>}
        <small>滚轮缩放　拖动平移</small>
        <MapControls zoom={chart.zoom} zoomBy={chart.zoomBy} reset={() => locate(null)} />
      </div>
      {inSpace && target && focus && <DistrictView key={target.code || target.name} cell={target}
        world={world} setWorld={setWorld}
        region={focus.name} regionId={focus.id} width={chart.width} height={chart.height} progress={progress}
        originX={originX} originY={originY} />}
    </div>
  )
}

export default function AdministrativeMap({ regions, anchor, onClose }: PanelProps & { regions: StarRegion[] }) {
  // 返回时保留刚才的航区图，供退场动画使用。
  const [layer, setLayer] = useState<{ id: string | null; detail: boolean }>({ id: null, detail: false })
  const [district, setDistrict] = useState<number | null>(null)
  const [world, setWorld] = useState<World | null>(null)
  const mapped = useMemo(() => regions.filter(r => r.controlPoints.length >= 3), [regions])
  const focus = mapped.find(r => r.id === layer.id)
  const detail = layer.detail && !!focus
  const toDistrict = () => setWorld(null)
  const toPlan = () => { toDistrict(); setDistrict(null) }
  const back = () => {
    toPlan()
    setLayer(prev => ({ ...prev, detail: false }))
  }
  return (
    <DetailFrame anchor={anchor} title="行政区划" onClose={onClose}
      onEscape={world ? toDistrict : district !== null ? toPlan : detail ? back : onClose}
      headerActions={
        <div className="atlas-level">
          {detail ? <button onClick={back} aria-label="返回星区地图">星区地图</button> : <span>星区地图</span>}
          {detail && (district !== null ? <>
            <button onClick={toPlan} aria-label="返回航区地图">航区地图</button>
            {world ? <>
              <button onClick={toDistrict} aria-label="返回立体地图">立体地图</button>
              <span>星系图</span>
            </> : <span>立体地图</span>}
          </> : <span>航区地图</span>)}
        </div>
      }>
      {mapped.length ? <Chart focus={focus} detail={detail} regions={mapped} district={district} inspect={setDistrict}
        world={world} setWorld={setWorld}
        open={id => setLayer({ id, detail: true })} />
        : <p className="detail-message">暂无星区边界</p>}
    </DetailFrame>
  )
}
