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
  onSelect?: () => void
}

const HEIGHT = { nation: 0.08, region: 0.15, district: 0.35, route: 0.38 }
const WHITE = new THREE.Color('#ffffff')

/** 多边形与航道共用同一轮廓、入场和高亮。线宽采用屏幕像素，缩放时不遮挡星体。 */
export default function MapShape({ kind, vertices, color, edge, index, selected, onSelect }: Props) {
  const route = kind === 'route'
  const nation = kind === 'nation'
  const district = kind === 'district'
  const y = HEIGHT[kind]
  const group = useRef<THREE.Group>(null)
  const fill = useRef<THREE.MeshBasicMaterial>(null)
  const stroke = useRef<ComponentRef<typeof Line>>(null)
  const glow = useRef<ComponentRef<typeof Line>>(null)
  const dots = useRef<THREE.PointsMaterial>(null)
  const hovered = useRef(false)
  const progress = useRef(0)
  const elapsed = useRef(0)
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
    elapsed.current += dt
    const fade = THREE.MathUtils.smoothstep(elapsed.current - (index % 9) * 0.05, 0, 0.58)
    progress.current = THREE.MathUtils.damp(progress.current, selected ? 1 : hovered.current ? 0.68 : 0, 9, dt)
    const t = progress.current
    group.current.position.y = y + 0.05 * t
    if (fill.current) fill.current.opacity = ((district ? 0.075 : 0.042) + 0.115 * t) * fade
    const line = stroke.current.material
    const halo = glow.current.material
    line.opacity = (route ? 0.96 : 0.80 + 0.2 * t) * fade
    line.color.copy(tint).lerp(WHITE, t * 0.64)
    halo.opacity = (route ? 0.23 : 0.13 + t * 0.15) * fade
    dots.current.opacity = (0.76 + 0.24 * t) * fade
    if (route) {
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
