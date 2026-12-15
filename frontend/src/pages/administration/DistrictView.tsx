import { useMemo } from 'react'
import { listWorlds } from '../../api/map'
import { LIGHT_YEARS_PER_UNIT } from '../../galaxy/starField'
import { partition } from '../../galaxy/wangting/partition'
import { useResource } from '../../hooks/useResource'
import { projectDistrict, type DistrictFrame } from './districtCamera'
import { districtSpace, districtWorlds, prepareSpace, type DistrictSpace } from './districtSpace'
import { useDistrictOrbit } from './useDistrictOrbit'
import type { DistrictCell } from './useDistrictPlan'
import DistrictBackdrop from './DistrictBackdrop'
import { Scale } from './MapLayers'
import MapControls from './MapControls'
import './districtView.css'

type Props = DistrictFrame & { cell: DistrictCell; region: string; regionId: string }

function WorldPositions({ regionId, district }: { regionId: string; district: string }) {
  const { data } = useResource(listWorlds, regionId)
  const worlds = useMemo(() => districtWorlds(data ?? [], regionId, district), [data, regionId, district])
  if (!worlds.length) return null
  return (
    <details className="atlas-worlds">
      <summary>世界坐标 · {worlds.length}</summary>
      <ul>
        {worlds.map(({ name, x, z }) => <li key={name}><strong>{name}</strong> X {x}　Z {z}</li>)}
      </ul>
    </details>
  )
}

function SpacePlot(props: Props & { space: DistrictSpace }) {
  const { cell, space, region, regionId, width, height } = props
  const model = useMemo(() => prepareSpace(space), [space])
  const orbit = useDistrictOrbit(model.center)
  const { view, angles, orient } = orbit
  const { paths, scale, lens } = projectDistrict(space, model, view, props)
  const volume = Math.round(space.volume * LIGHT_YEARS_PER_UNIT ** 3 / 1e8)
  return (
    <>
      <div className="atlas-field">
        <DistrictBackdrop lens={lens} />
        <svg ref={orbit.plot} className="atlas-orbit" role="img" aria-label={cell.name + '立体地图'}
          viewBox={`0 0 ${width} ${height}`} {...orbit.events}>
          <g transform={`translate(${lens.x} ${lens.y})`} fill="none" strokeLinecap="round" strokeDasharray="7 5">
            {paths.map((path, i) => path && (
              <g key={i} opacity={.56 + .14 * i}>
                <path d={path} stroke="#20ccff" strokeWidth="5" opacity=".2" />
                <path d={path} stroke="#a4f7ff" strokeWidth={1.35 + i * .19} />
              </g>
            ))}
          </g>
        </svg>
        <div className="atlas-caption">
          <span>{region}{cell.named && cell.code && '  /  ' + cell.code}</span>
          <strong>{cell.name}</strong>
        </div>
        <div className="atlas-angles" role="group" aria-label="观察角度">
          {Object.entries(angles).map(([name, angle]) => (
            <button key={name} onClick={() => orient(angle)}
              aria-pressed={view.interior === angle.interior && view.yaw === angle.yaw && view.pitch === angle.pitch}>
              {name}
            </button>
          ))}
        </div>
        <WorldPositions regionId={regionId} district={cell.name} />
        {lens.interior === 0 && <Scale scale={scale} />}
      </div>
      <div className="atlas-readout">
        <span>约 {volume.toLocaleString('zh-CN')} 亿立方光年
          {cell.record?.capital && <span className="atlas-capital">首府 {cell.record.capital}</span>}
        </span>
        <small>拖动旋转　滚轮缩放{view.zoom > 1 && '　右键平移'}</small>
        <MapControls zoom={view.zoom} minZoom={orbit.minZoom} zoomBy={orbit.zoomBy} reset={orbit.reset} />
      </div>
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
