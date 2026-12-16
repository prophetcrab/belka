import { memo, useMemo } from 'react'
import { listWorlds } from '../../api/map'
import type { World } from '../../types/map'
import { worldPoint } from '../regionEditor/positionInDistrict'
import { partition } from '../../galaxy/wangting/partition'
import { useResource } from '../../hooks/useResource'
import { projectDistrict, type DistrictFrame } from './districtCamera'
import { districtSpace, measureSpace, placedWorlds, prepareSpace, type DistrictSpace } from './districtSpace'
import { useDistrictOrbit } from './useDistrictOrbit'
import type { DistrictCell } from './useDistrictPlan'
import DistrictWire from './DistrictWire'
import DistrictBackdrop from './DistrictBackdrop'
import { Scale } from './MapLayers'
import MapControls from './MapControls'
import WorldMarker from './WorldMarker'
import SystemMap from './SystemMap'
import './districtView.css'

type Props = DistrictFrame & {
  cell: DistrictCell; region: string; regionId: string
  world: World | null; setWorld: (world: World | null) => void
}

const DistrictMetrics = memo(function DistrictMetrics({ space }: { space: DistrictSpace }) {
  const { cubicLightYears, spanLightYears } = measureSpace(space)
  return (
    <dl className="atlas-metrics" aria-label="航区空间数据">
      <div>
        <dt>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 1.5 18 6v8l-8 4.5L2 14V6Z M2 6l8 4.5L18 6 M10 10.5v8" />
          </svg>
          航区体积<span>立方光年</span>
        </dt>
        <dd>{Math.round(cubicLightYears).toLocaleString('zh-CN')}</dd>
      </div>
      <div>
        <dt>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 5v10 M18 5v10 M4 10h12 M7 7l-3 3 3 3 M13 7l3 3-3 3" />
          </svg>
          最大跨度<span>光年</span>
        </dt>
        <dd>{Math.round(spanLightYears).toLocaleString('zh-CN')}</dd>
      </div>
    </dl>
  )
})

function SpacePlot(props: Props & { space: DistrictSpace }) {
  const { cell, space, region, regionId, width, height, world, setWorld } = props
  const model = useMemo(() => prepareSpace(space), [space])
  const { data, error } = useResource(listWorlds, regionId)
  const worlds = useMemo(() => placedWorlds(data ?? [], regionId, cell.name).map(record => ({
    record, point: worldPoint(model, record.position),
  })), [data, model, regionId, cell.name])
  const orbit = useDistrictOrbit(model.center)
  const { view, angles, orient } = orbit
  const { paths, scale, lens } = projectDistrict(space, model, view, props)
  return (
    <>
      <div className="atlas-field" inert={!!world}>
        <DistrictBackdrop lens={lens} />
        <svg ref={orbit.plot} className="atlas-orbit" role="img" aria-label={cell.name + '立体地图'}
          viewBox={`0 0 ${width} ${height}`} {...orbit.events}>
          <DistrictWire paths={paths} lens={lens} />
        </svg>
        {worlds.map(({ record, point }) => <WorldMarker key={record.name} world={record} point={point}
          lens={lens} zoomBy={orbit.zoomBy} enter={setWorld} />)}
        <div className="atlas-caption">
          <span>{region}{cell.named && cell.code && '  /  ' + cell.code}</span>
          <strong>{cell.name}</strong>
        </div>
        <div className="atlas-instruments">
          <div className="atlas-angles" role="group" aria-label="观察角度">
            {Object.entries(angles).map(([name, angle]) => (
              <button key={name} onClick={() => orient(angle)}
                aria-pressed={view.interior === angle.interior && view.yaw === angle.yaw && view.pitch === angle.pitch}>
                {name}
              </button>
            ))}
          </div>
          <DistrictMetrics space={space} />
        </div>
        {!!worlds.length && <details className="atlas-worlds">
          <summary>重点世界 · {worlds.length}</summary>
          <ul>
            {worlds.map(({ record }) => <li key={record.name}>
              <button onClick={() => setWorld(record)}>
                <strong>{record.name}</strong>
                <small>{record.position.map((v, i) => (record.position.length === 3 ? 'XYZ' : 'XZ')[i] + ' ' +
                  Number(v.toFixed(5))).join('　')}</small>
              </button>
            </li>)}
          </ul>
        </details>}
        {lens.interior === 0 && <Scale scale={scale} />}
      </div>
      <div className="atlas-readout" inert={!!world}>
        {cell.record?.capital && <span>首府 {cell.record.capital}</span>}
        {error && <span role="alert">重点世界加载失败</span>}
        {!!worlds.length && <small>双击世界进入星系图</small>}
        <small>拖动旋转　滚轮缩放{view.zoom > 1 && '　右键平移'}</small>
        <MapControls zoom={view.zoom} minZoom={orbit.minZoom} zoomBy={orbit.zoomBy} reset={orbit.reset} />
      </div>
      {world && <SystemMap world={world} district={cell.name} back={() => setWorld(null)} />}
    </>
  )
}

export default function DistrictView(props: Props) {
  const { space, polygon } = props.cell
  const shape = useMemo(() => {
    if (space) return space
    // 编辑器中单独手绘的航区也沿用星盘的高度和厚度。
    try { return districtSpace(partition(polygon, 1).cells[0]) }
    catch { return null }
  }, [space, polygon])
  return (
    <div className="atlas-volume" style={{ opacity: props.progress }}>
      {shape ? <SpacePlot {...props} space={shape} /> : <p className="atlas-message">无法生成该航区的立体边界</p>}
    </div>
  )
}
