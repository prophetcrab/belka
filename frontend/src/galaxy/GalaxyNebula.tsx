import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { GalaxyPreset } from '../types'

interface GalaxyNebulaProps {
  preset: GalaxyPreset
}

/** 星云、网格线、魔法星点 —— 根据 preset.effectMode 切换 */
export default function GalaxyNebula({ preset }: GalaxyNebulaProps) {
  const ref = useRef<THREE.Points>(null)
  const materialRef = useRef<THREE.PointsMaterial>(null)

  const { positions, colors } = useMemo(() => {
    const { effectMode, nebulaCount, nebulaColor } = preset
    const pos: number[] = []
    const col: number[] = []

    const baseColor = new THREE.Color(nebulaColor)

    if (effectMode === 'nebula') {
      // 写实：柔和的紫色星云粒子，分布在旋臂区域
      for (let i = 0; i < nebulaCount; i++) {
        const angle = Math.random() * Math.PI * 2
        const radius = 0.5 + Math.random() * 6
        const height = (Math.random() - 0.5) * 0.6
        pos.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius)

        const c = baseColor.clone().multiplyScalar(0.3 + Math.random() * 0.7)
        col.push(c.r, c.g, c.b)
      }
    } else if (effectMode === 'sparkles') {
      // 奇幻：金色/粉色飘浮闪烁粒子
      for (let i = 0; i < nebulaCount; i++) {
        const angle = Math.random() * Math.PI * 2
        const radius = 0.3 + Math.random() * 7
        const height = (Math.random() - 0.5) * 1.5
        pos.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius)

        // 暖色调随机
        const warm = new THREE.Color().setHSL(0.08 + Math.random() * 0.15, 1, 0.5 + Math.random() * 0.4)
        col.push(warm.r, warm.g, warm.b)
      }
    } else {
      // cyberpunk grid: 环形网格线上的粒子
      const rings = 8
      for (let ring = 0; ring < rings; ring++) {
        const radius = 1 + ring * 0.8
        const particlesPerRing = Math.floor(nebulaCount / rings)
        for (let i = 0; i < particlesPerRing; i++) {
          const angle = (i / particlesPerRing) * Math.PI * 2
          pos.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
          const c = new THREE.Color().setHSL(0.55 + ring * 0.05, 1, 0.6)
          col.push(c.r, c.g, c.b)
        }
      }
    }

    return {
      positions: new Float32Array(pos),
      colors: new Float32Array(col),
    }
  }, [preset])

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y += 0.0005
    }
    if (materialRef.current && preset.effectMode === 'sparkles') {
      const t = state.clock.getElapsedTime()
      materialRef.current.opacity = 0.5 + Math.sin(t * 3) * 0.2
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={0.08}
        vertexColors
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        transparent
        opacity={0.5}
        sizeAttenuation
      />
    </points>
  )
}
