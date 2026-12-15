import { useEffect, useMemo, useCallback, useRef } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { OrbitControls, Line } from '@react-three/drei'
import * as THREE from 'three'
import GalaxyDisk from '../../galaxy/GalaxyDisk'
import RegionBorders from '../../galaxy/RegionBorders'
import DistrictVolume from '../../galaxy/wangting/DistrictVolume'
import { districtCount } from '../../data/districts'
import type { ReadoutRef } from '../../galaxy/wangting/DistrictReadout'
import { REGION_NAMES, REGION_COLORS, SUBREGION_COLORS, Y_EDIT } from './constants'
import type { Nation, SubRegion, World } from '../../types/map'
import { haloTex32Bright, dotTex32, STAR_OFFSETS } from '../../galaxy/utils'

// ── 发光顶点标记（绘制用，比展示用更大更亮） ──
function GlowVertex({ pos, color, isLast }: { pos: THREE.Vector3; color: string; isLast: boolean }) {
  const tex = useMemo(() => dotTex32(), [])
  const s = isLast ? 0.22 : 0.16
  return (
    <sprite position={[pos.x, Y_EDIT + 0.04, pos.z]} scale={[s, s, 1]}>
      <spriteMaterial map={tex} color={isLast ? '#ffffff' : color} transparent opacity={isLast ? 0.95 : 0.85}
        depthTest={false} depthWrite={false} blending={THREE.NormalBlending} />
    </sprite>
  )
}

// ── 普通顶点标记（展示用） ──
function VertexMarker({ pos, color }: { pos: THREE.Vector3; color: string }) {
  const tex = useMemo(() => dotTex32(), [])
  return (
    <sprite position={[pos.x, Y_EDIT + 0.04, pos.z]} scale={[0.12, 0.12, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={0.6} depthTest={false} depthWrite={false} blending={THREE.NormalBlending} />
    </sprite>
  )
}

// ── 多边形描边 ──
function PolygonLine({ points, color, yOffset = 0.02, closed = true, context = false }: { points: THREE.Vector3[]; color: string; yOffset?: number; closed?: boolean; context?: boolean }) {
  if (points.length < 2) return null
  const raw = points.map(p => [p.x, context ? 0 : Y_EDIT + yOffset, p.z] as [number, number, number])
  const pts = closed && points.length >= 3 ? [...raw, raw[0]] : raw
  return <Line points={pts} color={color} lineWidth={context ? 1.2 : 3} transparent
    opacity={context ? 0.36 : 0.65} depthWrite={!context} />
}

// ── 绘制中的多边形 ──
function DrawingLines({ points, color, closed = true }: { points: THREE.Vector3[]; color: string; closed?: boolean }) {
  if (points.length < 2) return null
  // 相邻点连线
  const segments: [number, number, number][] = []
  for (let i = 0; i < points.length - 1; i++) {
    segments.push([points[i].x, Y_EDIT + 0.06, points[i].z])
    segments.push([points[i + 1].x, Y_EDIT + 0.06, points[i + 1].z])
  }
  // 封闭区域才封边
  if (closed && points.length >= 3) {
    segments.push([points[points.length - 1].x, Y_EDIT + 0.06, points[points.length - 1].z])
    segments.push([points[0].x, Y_EDIT + 0.06, points[0].z])
    return <Line points={segments} color={color} lineWidth={2.5} transparent opacity={0.55} depthTest />
  }
  return <Line points={segments} color={color} lineWidth={2.5} transparent opacity={0.7} depthTest />
}

// ── 点击面 ──
function ClickPlane({ onPoint }: { onPoint: (v: THREE.Vector3) => void }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const p = e.point.clone()
    p.x = THREE.MathUtils.clamp(p.x, -7.5, 7.5)
    p.z = THREE.MathUtils.clamp(p.z, -7.5, 7.5)
    onPoint(p)
  }, [onPoint])
  const handleRight = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    e.nativeEvent.preventDefault()
  }, [])
  return (
    <mesh ref={meshRef} position={[0, Y_EDIT, 0]} rotation={[-Math.PI / 2, 0, 0]}
      onClick={handleClick} onContextMenu={handleRight}>
      <planeGeometry args={[15, 15]} />
      <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

// ═══════════════════════════════════════════
export default function EditorScene({ orbitRef, readout, regionId, allVertices, districts, routes, worlds, nations, drawingVertices, drawingColor, regionVertices, regionColor, highlightedRegionId, regionColors, distVertices, distColor, routeVertices, routeColor, onPoint, showLayers, selectedCell, onCellSelect, section }: {
  orbitRef: React.RefObject<React.ComponentRef<typeof OrbitControls> | null>
  readout: ReadoutRef
  section: boolean
  selectedCell?: number | null
  onCellSelect?: (index: number) => void
  regionId: string
  allVertices: Record<string, [number, number][]>
  districts: Record<string, SubRegion[]>
  routes: Record<string, SubRegion[]>
  worlds: Record<string, World[]>
  nations?: Nation[]
  drawingVertices?: [number, number][]
  drawingColor?: string
  regionVertices?: [number, number][]
  regionColor?: string
  highlightedRegionId?: string | null
  regionColors?: Record<string, string>
  distVertices?: [number, number][]
  distColor?: string
  routeVertices?: [number, number][]
  routeColor?: string
  onPoint?: (v: THREE.Vector3) => void
  showLayers: Record<string, boolean>
}) {
  const distList = districts[regionId] ?? []
  const spatial = districtCount(regionId) > 0
  const outline = allVertices[regionId]
  const inspect = !!onCellSelect && showLayers.district
  const outlines = useMemo(() => Object.entries(allVertices).map(([id, vertices]) => ({
    id, vertices, color: regionColors?.[id] || REGION_COLORS[id]?.fill || '#fff',
  })), [allVertices, regionColors])
  const size = useThree(s => s.size)
  useEffect(() => {
    const controls = orbitRef.current
    if (!inspect || !controls || !(controls.object instanceof THREE.PerspectiveCamera) || !outline?.length) return
    const target = controls.target.clone(), position = controls.object.position.clone()
    const bounds = new THREE.Box2().setFromPoints(outline.map(([x, z]) => new THREE.Vector2(x, z)))
    const center = bounds.getCenter(new THREE.Vector2())
    // 在左右工具栏之间留出边距，退出空间块选择时恢复绘图视角。
    const width = Math.max(size.width - 710, size.width * 0.44)
    const span = bounds.getSize(new THREE.Vector2())
    const distance = Math.max(span.x * size.height / width, span.y * .9 + .6) * 1.25 /
      (2 * Math.tan(THREE.MathUtils.degToRad(controls.object.fov / 2))) + span.y * .17
    controls.target.set(center.x, 0, center.y)
    controls.object.position.copy(controls.target).add(new THREE.Vector3(0, 0.74, 0.67).multiplyScalar(distance))
    controls.update()
    return () => {
      controls.target.copy(target)
      controls.object.position.copy(position)
      controls.update()
    }
  }, [inspect, outline, size.height, size.width, orbitRef])
  const routeList = routes[regionId] ?? []
  const worldHalo = useMemo(() => haloTex32Bright(), [])
  const drawVectors = (drawingVertices || []).map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
  const natColor = drawingColor || '#818cf8'
  const regVectors = (regionVertices || []).map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))

  return (
    <>
      <color attach="background" args={['#020818']} />
      <ambientLight intensity={0.03} />
      <GalaxyDisk light={0.62} animate={false} />
      <EffectComposer>
        <Bloom intensity={1.6} luminanceThreshold={0.22} luminanceSmoothing={0.8} mipmapBlur radius={0.7} />
      </EffectComposer>

      {/* 国家 — 已保存的 */}
      {showLayers.nation && nations && nations.map(n => {
        if (!n.vertices.length) return null
        const vecs = n.vertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={n.nation_id} renderOrder={inspect ? 3 : 0}>
            <PolygonLine points={vecs} color={n.color || '#818cf8'} yOffset={0.07} context={inspect} />
            {!inspect && vecs.map((v, i) => (
              <VertexMarker key={i} pos={v} color={n.color || '#818cf8'} />
            ))}
          </group>
        )
      })}

      {/* 国家 — 正在绘制的 */}
      {drawingVertices && drawingVertices.length > 0 && (
        <group>
          <DrawingLines points={drawVectors} color={natColor} />
          {drawVectors.map((v, i) => (
            <GlowVertex key={i} pos={v} color={natColor} isLast={i === drawVectors.length - 1} />
          ))}
        </group>
      )}

      {/* 星区 */}
      {showLayers.region && <RegionBorders outlines={outlines} mode={inspect ? 'context' : 'edit'}
        height={inspect ? 0 : Y_EDIT + 0.06} omit={inspect ? regionId : highlightedRegionId ?? undefined} />}

      {/* 星区 — 正在绘制 */}
      {regionVertices && regionVertices.length > 0 && (
        <group>
          <DrawingLines points={regVectors} color={regionColor || '#f87171'} />
          {regVectors.map((v, i) => (
            <GlowVertex key={i} pos={v} color={regionColor || '#f87171'} isLast={i === regVectors.length - 1} />
          ))}
        </group>
      )}

      {/* 航区 — 正在绘制 */}
      {distVertices && distVertices.length > 0 && (() => {
        const vecs = distVertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group>
            <DrawingLines points={vecs} color={distColor || '#fbbf24'} />
            {vecs.map((v, i) => (
              <GlowVertex key={i} pos={v} color={distColor || '#fbbf24'} isLast={i === vecs.length - 1} />
            ))}
          </group>
        )
      })()}

      {/* 航区 */}
      {showLayers.district && spatial && outline && (
        <DistrictVolume readout={readout} name={REGION_NAMES[regionId]} regionId={regionId} outline={outline} active={selectedCell ?? undefined} section={section}
          onPick={onPoint ? undefined : onCellSelect} />
      )}
      {showLayers.district && !spatial && distList.map((sr, si) => {
        const colors = SUBREGION_COLORS.district
        const vecs = sr.vertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={`d${si}`}>
            <PolygonLine points={vecs} color={colors.fill} yOffset={0.05} />
            {vecs.map((v, vi) => (
              <VertexMarker key={vi} pos={v} color={colors.edge} />
            ))}
          </group>
        )
      })}

      {/* 航道 — 正在绘制 */}
      {routeVertices && routeVertices.length > 0 && (() => {
        const vecs = routeVertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group>
            <DrawingLines points={vecs} color={routeColor || '#22d3ee'} closed={false} />
            {vecs.map((v, i) => (
              <GlowVertex key={i} pos={v} color={routeColor || '#22d3ee'} isLast={i === vecs.length - 1} />
            ))}
          </group>
        )
      })()}

      {/* 航道 */}
      {showLayers.route && routeList.map((sr, si) => {
        const colors = SUBREGION_COLORS.route
        const vecs = sr.vertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={`r${si}`}>
            <PolygonLine points={vecs} color={colors.fill} yOffset={0.05} closed={false} />
            {vecs.map((v, vi) => (
              <VertexMarker key={vi} pos={v} color={colors.edge} />
            ))}
          </group>
        )
      })}

      {/* 世界 */}
      {showLayers.world && Object.entries(worlds).map(([key, wList]) =>
        wList.map((w, wi) => {
          if (w.position == null) return null
          const [wx, wz] = w.position
          const stars = w.stars?.length ? w.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
          const offs = STAR_OFFSETS[Math.min(stars.length, 4) - 1] || STAR_OFFSETS[0]
          return stars.slice(0, 4).map((s, si) => (
            <sprite key={`${key}_${wi}_s${si}`} position={[wx + offs[si][0], Y_EDIT + 0.15 + si * 0.005, wz + offs[si][1]]} scale={[0.025, 0.025, 1]}>
              <spriteMaterial map={worldHalo} color={s.color || '#ffcc44'} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          ))
        })
      )}

      {/* 点击面（仅绘制模式激活时） */}
      {onPoint && <ClickPlane onPoint={onPoint} />}

      <OrbitControls
        ref={orbitRef}
        enableRotate={inspect && !onPoint}
        enableZoom={true}
        enablePan={true}
        mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 0 }}
        minZoom={2}
        maxZoom={50}
        zoomSpeed={0.8}
        panSpeed={0.8}
      />
    </>
  )
}
