import { useMemo, useCallback, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { OrbitControls, Line } from '@react-three/drei'
import * as THREE from 'three'
import GalaxyCore from '../../galaxy/GalaxyCore'
import SpiralArms from '../../galaxy/SpiralArms'
import { REGION_COLORS, SUBREGION_COLORS, Y_EDIT } from './types'
import type { SubRegion, World } from './types'

let orbitRef: any = null
export function getOrbitRef() { return orbitRef }

interface Nation {
  nation_id: string
  name: string
  color: string
  vertices: [number, number][]
}

// ── 纹理（模块级缓存） ──
let _haloTex: THREE.Texture | null = null
function haloTexture(): THREE.Texture {
  if (_haloTex) return _haloTex
  const c = document.createElement('canvas'); c.width = 32; c.height = 32
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.5)'); g.addColorStop(0.7, 'rgba(255,255,255,0.08)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32)
  _haloTex = new THREE.CanvasTexture(c)
  return _haloTex
}

let _dotTex: THREE.Texture | null = null
function dotTexture(): THREE.Texture {
  if (_dotTex) return _dotTex
  const c = document.createElement('canvas'); c.width = 32; c.height = 32
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.06, 'rgba(255,255,255,1)')
  g.addColorStop(0.15, 'rgba(255,255,255,0.6)'); g.addColorStop(0.3, 'rgba(255,255,255,0.15)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32)
  _dotTex = new THREE.CanvasTexture(c)
  return _dotTex
}

// ── 发光顶点标记（绘制用，比展示用更大更亮） ──
function GlowVertex({ pos, color, isLast }: { pos: THREE.Vector3; color: string; isLast: boolean }) {
  const tex = useMemo(() => dotTexture(), [])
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
  const tex = useMemo(() => dotTexture(), [])
  return (
    <sprite position={[pos.x, Y_EDIT + 0.04, pos.z]} scale={[0.12, 0.12, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={0.6} depthTest={false} depthWrite={false} blending={THREE.NormalBlending} />
    </sprite>
  )
}

// ── 多边形描边 ──
function PolygonLine({ points, color, yOffset = 0.02 }: { points: THREE.Vector3[]; color: string; yOffset?: number }) {
  if (points.length < 2) return null
  const raw = points.map(p => [p.x, Y_EDIT + yOffset, p.z] as [number, number, number])
  const pts = points.length >= 3 ? [...raw, raw[0]] : raw
  return <Line points={pts} color={color} lineWidth={3} transparent opacity={0.65} depthTest />
}

// ── 绘制中的多边形 ──
function DrawingLines({ points, color }: { points: THREE.Vector3[]; color: string }) {
  if (points.length < 2) return null
  // 相邻点连线
  const segments: [number, number, number][] = []
  for (let i = 0; i < points.length - 1; i++) {
    segments.push([points[i].x, Y_EDIT + 0.06, points[i].z])
    segments.push([points[i + 1].x, Y_EDIT + 0.06, points[i + 1].z])
  }
  // 三点以上封边
  if (points.length >= 3) {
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
export default function EditorScene({ regionId, allVertices, subRegions, worlds, nations, drawingVertices, drawingColor, regionVertices, regionColor, highlightedRegionId, regionColors, distVertices, distColor, onPoint, showLayers }: {
  regionId: string
  allVertices: Record<string, [number, number][]>
  subRegions: Record<string, SubRegion[]>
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
  onPoint?: (v: THREE.Vector3) => void
  showLayers: Record<string, boolean>
}) {
  const list = subRegions[regionId] ?? []
  const worldHalo = useMemo(() => haloTexture(), [])
  const drawVectors = (drawingVertices || []).map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
  const natColor = drawingColor || '#818cf8'
  const regVectors = (regionVertices || []).map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))

  return (
    <>
      <color attach="background" args={['#020818']} />
      <ambientLight intensity={0.03} />
      <GalaxyCore rotate={false} />
      <SpiralArms rotate={false} />
      <EffectComposer>
        <Bloom intensity={2.5} luminanceThreshold={0.05} luminanceSmoothing={0.8} mipmapBlur radius={0.7} />
      </EffectComposer>

      {/* 国家 — 已保存的 */}
      {showLayers.nation && nations && nations.map(n => {
        if (!n.vertices.length) return null
        const vecs = n.vertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={n.nation_id}>
            <PolygonLine points={vecs} color={n.color || '#818cf8'} yOffset={0.07} />
            {vecs.map((v, i) => (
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
      {showLayers.region && Object.entries(allVertices).map(([id, pts]) => {
        const regColors = REGION_COLORS[id] ?? { fill: '#fff', edge: '#fff' }
        const customColor = regionColors?.[id] || regColors.fill
        const isHighlighted = id === highlightedRegionId
        const color = isHighlighted ? (regionColor || '#f87171') : customColor
        const vecs = pts.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={id}>
            <PolygonLine points={vecs} color={color} yOffset={isHighlighted ? 0.06 : 0.02} />
            {vecs.map((v, i) => (
              <VertexMarker key={i} pos={v} color={isHighlighted ? '#fca5a5' : color} />
            ))}
          </group>
        )
      })}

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
      {showLayers.district && list.filter(s => s.kind === 'district').map((sr, si) => {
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

      {/* 航道 */}
      {showLayers.route && list.filter(s => s.kind === 'route').map((sr, si) => {
        const colors = SUBREGION_COLORS.route
        const vecs = sr.vertices.map(([x, z]) => new THREE.Vector3(x, Y_EDIT, z))
        return (
          <group key={`r${si}`}>
            <PolygonLine points={vecs} color={colors.fill} yOffset={0.05} />
            {vecs.map((v, vi) => (
              <VertexMarker key={vi} pos={v} color={colors.edge} />
            ))}
          </group>
        )
      })}

      {/* 世界 */}
      {showLayers.world && Object.entries(worlds).map(([key, wList]) =>
        wList.filter(w => w.position && (w.position[0] !== 0 || w.position[1] !== 0)).map((w, wi) => {
          const stars = w.stars?.length ? w.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
          const offs = stars.length === 1 ? [[0, 0]] : stars.length === 2 ? [[-0.06, 0], [0.06, 0]] : stars.length === 3 ? [[0, 0], [-0.08, -0.04], [0.08, -0.04]] : [[-0.06, -0.04], [0.06, -0.04], [-0.06, 0.04], [0.06, 0.04]]
          return stars.slice(0, 4).map((s, si) => (
            <sprite key={`${key}_${wi}_s${si}`} position={[w.position[0] + offs[si][0], Y_EDIT + 0.15 + si * 0.005, w.position[1] + offs[si][1]]} scale={[0.025, 0.025, 1]}>
              <spriteMaterial map={worldHalo} color={s.color || '#ffcc44'} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          ))
        })
      )}

      {/* 点击面（仅绘制模式激活时） */}
      {onPoint && <ClickPlane onPoint={onPoint} />}

      <OrbitControls
        ref={(r: any) => { orbitRef = r }}
        enableRotate={false}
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
