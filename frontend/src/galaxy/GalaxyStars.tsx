import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** 背景星空 */
export default function GalaxyStars() {
  const ref = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const count = 3000
    const pos: number[] = []
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const radius = 15 + Math.random() * 35
      pos.push(
        Math.cos(theta) * Math.sin(phi) * radius,
        Math.sin(theta) * Math.sin(phi) * radius,
        Math.cos(phi) * radius,
      )
    }
    return new Float32Array(pos)
  }, [])

  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y += 0.0003
      ref.current.rotation.x += 0.0001
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color="#ffffff"
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        transparent
        opacity={0.7}
      />
    </points>
  )
}
