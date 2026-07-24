import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { GalaxyPreset } from '../types'

interface SpiralArmsProps {
  preset: GalaxyPreset
}

/** 对数螺旋旋臂粒子系统 */
export default function SpiralArms({ preset }: SpiralArmsProps) {
  const pointsRef = useRef<THREE.Points>(null)

  const { positions, colors } = useMemo(() => {
    const { armCount, particleCount, spiralTightness, armColors } = preset
    const particlesPerArm = Math.floor(particleCount / armCount)

    const pos: number[] = []
    const col: number[] = []

    const colorStops = armColors.map((c) => new THREE.Color(c))

    for (let arm = 0; arm < armCount; arm++) {
      const armAngle = (arm / armCount) * Math.PI * 2

      for (let i = 0; i < particlesPerArm; i++) {
        // t: 0=中心 1=边缘
        const t = i / particlesPerArm

        // 对数螺旋: r = a * e^(b*θ)，简化实现
        const radius = 0.4 + t * 7
        const spiralAngle = armAngle + radius * spiralTightness * 6

        // 粒子在旋臂周围随机散开，距离中心越远散得越开
        const spread = 0.15 + t * 0.8
        const randomAngle = (Math.random() - 0.5) * spread
        const randomRadius = (Math.random() - 0.5) * spread * 0.8

        const finalRadius = radius + randomRadius
        const finalAngle = spiralAngle + randomAngle

        // 高度随半径减小（星系扁平化）
        const height = (Math.random() - 0.5) * (0.3 - t * 0.25)

        const x = Math.cos(finalAngle) * finalRadius
        const z = Math.sin(finalAngle) * finalRadius

        pos.push(x, height, z)

        // 颜色在色阶间插值
        const colorIndex = t * (colorStops.length - 1)
        const ci = Math.min(Math.floor(colorIndex), colorStops.length - 2)
        const cf = colorIndex - ci
        const color = colorStops[ci].clone().lerp(colorStops[ci + 1], cf)

        col.push(color.r, color.g, color.b)
      }
    }

    return {
      positions: new Float32Array(pos),
      colors: new Float32Array(col),
    }
  }, [preset])

  useFrame(() => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += 0.0008
    }
  })

  return (
    <points ref={pointsRef}>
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
        size={0.04}
        vertexColors
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        transparent
        opacity={0.85}
      />
    </points>
  )
}
