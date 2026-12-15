import { useMemo, useRef, type ComponentRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { dotTex16 } from './utils'

type ShapeKind = 'nation' | 'region' | 'district' | 'route'
interface Props {
  kind: ShapeKind
  vertices: number[][]
  color: string
  edge: string
  index: number
  selected?: boolean
  concealed?: boolean
  onSelect?: () => void
}

export const REGION_HEIGHT = 0.15
const HEIGHT = { nation: 0.08, region: REGION_HEIGHT, district: 0.35, route: 0.38 }
const WHITE = new THREE.Color('#ffffff')

/** 多边形与航道共用同一轮廓、入场和高亮。线宽采用屏幕像素，缩放时不遮挡星体。 */
export default function MapShape({ kind, vertices, color, edge, index, selected, onSelect, concealed }: Props) {
  const route = kind === 'route'
  const nation = kind === 'nation'
  const district = kind === 'district'
  const region = kind === 'region'
  const y = HEIGHT[kind]
  const group = useRef<THREE.Group>(null)
  const fill = useRef<THREE.MeshBasicMaterial>(null)
  const stroke = useRef<ComponentRef<typeof Line>>(null)
  const glow = useRef<ComponentRef<typeof Line>>(null)
  const dots = useRef<THREE.PointsMaterial>(null)
  const hovered = useRef(false)
  const progress = useRef(0)
  const elapsed = useRef(0)
  const motion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const visibility = useRef(concealed ? 0 : 1)
  const tint = useMemo(() => new THREE.Color(edge), [edge])
  const { shape, points, markers } = useMemo(() => {
    const pts = vertices.map(([x, z]) => new THREE.Vector3(x, 0, z))
    return {
      shape: route || nation ? null : new THREE.Shape(vertices.map(([x, z]) => new THREE.Vector2(x, z))),
      points: route ? pts : [...pts, pts[0]],
      markers: new Float32Array(pts.flatMap(v => v.toArray())),
    }
  }, [vertices, route, nation])

  useFrame((_, dt) => {
    if (!group.current || !stroke.current || !glow.current || !dots.current) return
    const still = motion.matches
    elapsed.current += dt
    const enter = still ? 1 : THREE.MathUtils.smoothstep(elapsed.current - (index % 9) * 0.05, 0, 0.65)
    visibility.current = still ? Number(!concealed) : THREE.MathUtils.clamp(visibility.current + (concealed ? -2.5 : 3) * dt, 0, 1)
    const fade = enter * THREE.MathUtils.smoothstep(visibility.current, 0, 1)
    group.current.visible = fade > 0
    if (concealed) hovered.current = false
    if (!group.current.visible) return
    const target = selected ? 1 : hovered.current ? 0.68 : 0
    progress.current = still ? target : THREE.MathUtils.damp(progress.current, target, 9, dt)
    const t = progress.current
    // 星区始终贴在同一平面。公共底线由 RegionBorders 统一绘制，单区只追加交互高亮。
    group.current.position.y = region ? y : y + 0.05 * t
    if (fill.current) fill.current.opacity = ((district ? 0.075 : 0.031) + 0.096 * t) * fade
    const accent = !region || t > .002 || !!concealed
    stroke.current.visible = glow.current.visible = dots.current.visible = accent
    if (!accent) return
    const weight = region && !concealed ? t : 1
    const line = stroke.current.material
    const halo = glow.current.material
    line.opacity = (route ? 0.96 : 0.80 + 0.2 * t) * fade * weight
    line.color.copy(tint).lerp(WHITE, t * 0.64)
    halo.opacity = (route ? 0.23 : 0.12 + t * 0.16 + .24 * (1 - enter)) * fade * weight
    dots.current.opacity = (0.76 + 0.24 * t) * fade * weight
    if (route && !still) {
      line.dashOffset -= dt * 0.35
      halo.dashOffset -= dt * 0.2
    }
  })

  function select(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation()
    if (e.delta < 5) onSelect?.()
  }

  return (
    <group ref={group} position={[0, y, 0]} renderOrder={route ? 3 : district ? 2 : 1}>
      {shape && (
        <mesh rotation={[Math.PI / 2, 0, 0]}
          onPointerOver={onSelect ? () => { hovered.current = true } : undefined}
          onPointerOut={onSelect ? () => { hovered.current = false } : undefined}
          onClick={onSelect ? select : undefined}>
          <shapeGeometry args={[shape]} />
          <meshBasicMaterial ref={fill} color={color} transparent opacity={0}
            depthWrite={false} side={THREE.DoubleSide} forceSinglePass />
        </mesh>
      )}
      <Line ref={glow} points={points} color={edge} lineWidth={route || nation ? 5 : 3.2}
        dashed={route} dashSize={0.26} gapSize={0.16} transparent opacity={0} depthWrite={false} renderOrder={1} />
      <Line ref={stroke} points={points} color={edge} lineWidth={nation ? 2.2 : route ? 1.85 : 1.15}
        dashed={route} dashSize={0.18} gapSize={0.12} transparent opacity={0} depthWrite={false} renderOrder={2} />
      {/* 每个多边形仅一次顶点绘制，包含所有标记。 */}
      <points renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[markers, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={dots} map={dotTex16()} size={route ? 5 : 3.6} sizeAttenuation={false}
          color={edge} transparent opacity={0} depthWrite={false} />
      </points>
    </group>
  )
}
