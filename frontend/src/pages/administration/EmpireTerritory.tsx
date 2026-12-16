import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listDrawnDistricts } from '../../api/map'
import { districtCount } from '../../data/districts'
import { M34_PATH } from '../../data/navigation'
import { STAR_REGIONS } from '../../data/starRegions'
import { useResource } from '../../hooks/useResource'
import type { StarRegion } from '../../types/map'
import GalaxyBackdrop from './GalaxyBackdrop'
import { BorderLights, Grid, Sectors } from './MapLayers'
import { bounds } from './mapGeometry'
import { projectedShare } from './galaxySurvey'
import { empireTerritory, type Territory } from './territory'
import { useOverviewChart } from './useChart'
import './empireTerritory.css'

type Measure = 'cubicLightYears' | 'districts'
type Sector = Territory['sectors'][number]
const measures = { cubicLightYears: '疆域体积', districts: '航区数量' } as const
const integer = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
const volume = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const share = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1, minimumFractionDigits: 1 })

function TerritoryMap({ sectors, active, preview, select }: {
  sectors: Sector[]
  active: Sector
  preview: (id: string | null) => void
  select: (id: string) => void
}) {
  const regions = useMemo(() => sectors.map(s => s.region), [sectors])
  const box = useMemo(() => bounds(regions.flatMap(r => r.controlPoints)), [regions])
  const chart = useOverviewChart(box)
  const current = sectors.indexOf(active)
  return (
    <div className="territory-map">
      <GalaxyBackdrop chart={chart} />
      <svg ref={chart.svg} role="group" aria-label="贝尔卡帝国疆域图"
        viewBox={`0 0 ${chart.width} ${chart.height}`} onPointerLeave={() => preview(null)}>
        <Grid chart={chart} />
        <Sectors chart={chart} regions={regions} current={current} open={select} compact
          hover={i => preview(i === null ? null : regions[i].id)} />
        <BorderLights chart={chart} regions={regions} active={current} />
      </svg>
    </div>
  )
}

function TerritorySummary({ territory }: { territory: Territory }) {
  const area = projectedShare(territory.sectors.map(s => s.region))
  return (
    <div className="territory-summary">
      <h3 id="territory-title"><span aria-hidden="true">01</span>帝国疆域</h3>
      <p>贝尔卡帝国的疆域从银心延伸至外盘过渡区，约占
        <Link className="territory-link" to={M34_PATH} state={{ fromOverview: true }} aria-label="母星系 M34">母星系 M34</Link>
        可见盘面的 <b>{share.format(area)}</b>。全境划分为
        <span> <b>{territory.sectors.length}</b> 个星区</span>，下辖
        <span> <b>{integer.format(territory.districts)}</b> 个航区</span>。</p>
      <dl className="territory-measures">
        <div>
          <dt>疆域总体积</dt>
          <dd>{volume.format(territory.cubicLightYears / 1e12)}<small>万亿立方光年</small></dd>
        </div>
        <div>
          <dt>最大跨度</dt>
          <dd>{integer.format(territory.spanLightYears)}<small>光年</small></dd>
        </div>
      </dl>
    </div>
  )
}

function SectorReadout({ sector }: { sector: Sector }) {
  const { region, districts, cubicLightYears, spanLightYears } = sector
  const description = STAR_REGIONS.find(r => r.id === region.id)?.description ?? region.subtitle
  return (
    <div className="territory-readout" aria-live="polite">
      <div className="territory-profile">
        <h4><i style={{ background: region.edgeColor }} />{region.name}</h4>
        {description && <p>{description}</p>}
      </div>
      <dl>
        <div><dt>航区</dt><dd>{integer.format(districts)}</dd></div>
        <div><dt>体积</dt><dd>{volume.format(cubicLightYears / 1e12)} <small>万亿立方光年</small></dd></div>
        <div><dt>最大跨度</dt><dd>{integer.format(spanLightYears)} <small>光年</small></dd></div>
      </dl>
    </div>
  )
}

function TerritoryView({ territory }: { territory: Territory }) {
  const [metric, setMetric] = useState<Measure>('cubicLightYears')
  const [selected, select] = useState('wangting')
  const [hovered, preview] = useState<string | null>(null)
  const { sectors } = territory
  const pinned = sectors.find(s => s.region.id === selected) ?? sectors[0]
  const active = sectors.find(s => s.region.id === hovered) ?? pinned
  const sorted = useMemo(() => [...sectors].sort((a, b) => b[metric] - a[metric]), [metric, sectors])
  const byVolume = metric === 'cubicLightYears'
  return (
    <section className="empire-territory" aria-labelledby="territory-title">
      <div className="territory-hero">
        <TerritorySummary territory={territory} />
        <TerritoryMap sectors={sectors} active={active} preview={preview} select={select} />
      </div>
      <div className="territory-head">
        <h4>星区分布</h4>
        <span>{byVolume ? '万亿立方光年' : '共 ' + integer.format(territory.districts) + ' 个'}</span>
        <div role="group" aria-label="星区比较指标">
          {(Object.keys(measures) as Measure[]).map(key => (
            <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{measures[key]}</button>
          ))}
        </div>
      </div>
      <div className="territory-ranking">
        {sorted.map(sector => {
          const { region } = sector
          const value = sector[metric]
          const ratio = territory[metric] ? value / territory[metric] : 0
          return (
            <button key={region.id} data-active={active === sector} aria-pressed={pinned === sector}
              onPointerEnter={() => preview(region.id)} onPointerLeave={() => preview(null)}
              onFocus={() => preview(region.id)} onBlur={() => preview(null)} onClick={() => select(region.id)}>
              <span>{region.name}</span>
              <span className="territory-bar" aria-hidden="true">
                <i style={{ background: region.edgeColor, width: (value / (sorted[0][metric] || 1)) * 100 + '%' }} />
              </span>
              <strong>{byVolume ? volume.format(value / 1e12) : integer.format(value)}</strong>
              <small>{share.format(ratio)}</small>
            </button>
          )
        })}
      </div>
      <SectorReadout sector={active} />
    </section>
  )
}

export default function EmpireTerritory({ regions }: { regions: StarRegion[] }) {
  const manual = regions.some(region => !districtCount(region.id))
  const { data, error } = useResource(listDrawnDistricts, manual ? 'drawn' : null)
  const territory = useMemo(() => empireTerritory(regions, data ?? undefined), [regions, data])
  if (!territory.sectors.length) return <p className="detail-message">暂无帝国疆域资料</p>
  if (manual && !data) return <p className="detail-message">{error ? '航区资料读取失败' : '正在读取航区资料'}</p>
  return <TerritoryView territory={territory} />
}
