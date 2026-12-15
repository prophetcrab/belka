import { useMemo, useRef, type ComponentRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { MathUtils, type PointsMaterial } from 'three'
import { regionEdges, type RegionOutline } from './regionEdges'
import { dotTex16 } from './utils'

interface Props {
  outlines: RegionOutline[]
  omit?: string | ReadonlySet<string>
  height: number
  mode?: 'map' | 'edit' | 'context'
}

export default function RegionBorders({ outlines, omit, height, mode = 'map' }: Props) {
  const { points, colors, positions, tints } = useMemo(() => regionEdges(outlines, omit), [outlines, omit])
  const line = useRef<ComponentRef<typeof Line>>(null)
  const glow = useRef<ComponentRef<typeof Line>>(null)
  const dots = useRef<PointsMaterial>(null)
  const time = useRef(0)
  const animate = useMemo(() => !matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const map = mode === 'map'
  const context = mode === 'context'
  useFrame((_, dt) => {
    if (!map || !animate || time.current >= .65) return
    time.current += dt
    const fade = MathUtils.smoothstep(time.current, 0, .65)
    if (line.current) line.current.material.opacity = .86 * fade
    if (glow.current) glow.current.material.opacity = (.13 + .24 * (1 - fade)) * fade
    if (dots.current) dots.current.opacity = .76 * fade
  })

  return (
    <group position={[0, height, 0]} renderOrder={context ? 3 : 1}>
      {map && !!points.length && <Line ref={glow} segments points={points} vertexColors={colors}
        transparent opacity={.13} depthWrite={false} lineWidth={3.2} renderOrder={1} />}
      {!!points.length && <Line ref={line} segments points={points} vertexColors={colors}
        transparent opacity={context ? .36 : map ? .86 : .65} depthWrite={false}
        lineWidth={mode === 'edit' ? 3 : 1.2} renderOrder={2} />}
      {!context && !!positions.length && <points renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[tints, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={dots} map={dotTex16()} size={map ? 3.6 : .12} sizeAttenuation={!map}
          vertexColors transparent opacity={map ? .76 : .6} depthWrite={false} />
      </points>}
    </group>
  )
}
