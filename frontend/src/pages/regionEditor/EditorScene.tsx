import { useMemo } from 'react'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import GalaxyDisk from '../../galaxy/GalaxyDisk'
import RegionBorders from '../../galaxy/RegionBorders'
import DistrictVolume from '../../galaxy/wangting/DistrictVolume'
import { districtCount } from '../../data/districts'
import { haloTex32Bright, STAR_OFFSETS } from '../../galaxy/utils'
import { REGION_COLORS, SUBREGION_COLORS, Y_EDIT } from './constants'
import type { RegionEditor } from './useRegionEditor'
import type { Point } from './geometry'

function Outline({ points, color, closed = true, dim, height }: {
  points: Point[]; color: string; closed?: boolean; dim: boolean; height: number
}) {
  if (points.length < 2) return null
  const path = points.map(([x, z]) => new THREE.Vector3(x, height, z))
  if (closed && points.length >= 3) path.push(path[0])
  return <Line points={path} color={color} lineWidth={dim ? 1.2 : 2.2}
    transparent opacity={dim ? .35 : .73} depthWrite={false} />
}

export default function EditorScene({ editor }: { editor: RegionEditor }) {
  const { tool, selection, editing, inspect, layers, regionId, parent, section, readout, selectCell } = editor
  const { districts, routes, nations, regions, worlds } = editor.data
  const spatial = districtCount(regionId) > 0
  const outlines = useMemo(() => regions.map(r => ({
    id: r.region_id, vertices: r.vertices, color: r.color || REGION_COLORS[r.region_id]?.fill || '#fff',
  })), [regions])
  const omit = inspect ? regionId : editing && tool === 'region' ? selection?.id : undefined
  const dim = inspect || editing
  const height = inspect ? 0 : Y_EDIT
  const worldHalo = useMemo(() => haloTex32Bright(), [])

  return (
    <>
      <color attach="background" args={['#020818']} />
      <GalaxyDisk light={.62} animate={false} />
      <EffectComposer>
        <Bloom intensity={1.27} luminanceThreshold={.22} luminanceSmoothing={.8} mipmapBlur radius={.7} />
      </EffectComposer>

      {/* 编辑中的轮廓由屏幕叠层接管，拖动过程不重建星区或航区几何。 */}
      {layers.nation && nations.map(n => tool === 'nation' && editing && n.nation_id === selection?.id ? null :
        <Outline key={n.nation_id} points={n.vertices} color={n.color || '#818cf8'} dim={dim} height={height} />)}
      {layers.region && <RegionBorders outlines={outlines} mode={dim ? 'context' : 'edit'}
        height={height} omit={omit} />}

      {layers.district && spatial && parent && !(editing && tool === 'region') && (
        <DistrictVolume readout={readout} name={parent.name} regionId={regionId} outline={parent.vertices}
          active={inspect ? selection?.cell ?? undefined : undefined} section={inspect && section}
          onPick={inspect ? selectCell : undefined} />
      )}
      {layers.district && !spatial && districts[regionId]?.map(d => tool === 'district' && editing && d.name === selection?.id ? null :
        <Outline key={d.name} points={d.vertices} color={SUBREGION_COLORS.district.fill} dim={dim} height={height} />)}
      {layers.route && routes[regionId]?.map(r => tool === 'route' && editing && r.name === selection?.id ? null :
        <Outline key={r.name} points={r.vertices} color={SUBREGION_COLORS.route.fill} closed={false} dim={dim} height={height} />)}

      {/* 世界 */}
      {layers.world && Object.entries(worlds).map(([key, wList]) =>
        wList.map((w, wi) => {
          if (w.position == null) return null
          const [wx, wy, wz] = w.position.length === 3 ? w.position : [w.position[0], Y_EDIT, w.position[1]]
          const stars = w.stars?.length ? w.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
          const offs = STAR_OFFSETS[Math.min(stars.length, 4) - 1] || STAR_OFFSETS[0]
          return stars.slice(0, 4).map((s, si) => (
            <sprite key={`${key}_${wi}_s${si}`} position={[wx + offs[si][0], inspect ? wy : Y_EDIT, wz + offs[si][1]]} scale={[0.025, 0.025, 1]}>
              <spriteMaterial map={worldHalo} color={s.color || '#ffcc44'} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          ))
        })
      )}
    </>
  )
}
