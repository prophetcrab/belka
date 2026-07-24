import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { GalaxyPreset } from '../types'

interface GalaxyCoreProps {
  preset: GalaxyPreset
}

/** 星系中心发光核心 */
export default function GalaxyCore({ preset }: GalaxyCoreProps) {
  const groupRef = useRef<THREE.Group>(null)
  const innerGlowRef = useRef<THREE.Mesh>(null)
  const outerGlowRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (innerGlowRef.current) {
      const s = 1 + Math.sin(t * 2) * 0.05
      innerGlowRef.current.scale.setScalar(s)
    }
    if (outerGlowRef.current) {
      outerGlowRef.current.rotation.y += 0.001
      outerGlowRef.current.material = (outerGlowRef.current.material as THREE.ShaderMaterial).clone?.() ??
        outerGlowRef.current.material
    }
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.0005
    }
  })

  return (
    <group ref={groupRef}>
      {/* 内核实心 */}
      <mesh>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshBasicMaterial color={preset.coreColor} />
      </mesh>

      {/* 内层辉光 */}
      <mesh ref={innerGlowRef}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshBasicMaterial
          color={preset.coreGlowColor}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>

      {/* 外层光晕 */}
      <mesh ref={outerGlowRef}>
        <ringGeometry args={[0.5, 1.5, 64]} />
        <meshBasicMaterial
          color={preset.coreGlowColor}
          transparent
          opacity={0.12}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
