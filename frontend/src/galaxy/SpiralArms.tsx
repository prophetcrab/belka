import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// ============================================================
// 柔光圆粒子着色器
// ============================================================
const vert = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 1.4 * (35.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
  }
`

const frag = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = 1.0 - smoothstep(0.0, 0.5, d);
    alpha = pow(alpha, 0.55);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`

// ============================================================
// 参数
// ============================================================
const ARM_COUNT = 4
const STRANDS_PER_ARM = 6 // 每臂多条子束 → 不规则边缘 + 加粗
const PARTICLES_PER_STRAND = 350 // 每束粒子数（总臂粒子数不变）
const DISK_PARTICLES = 42000 // 臂间盘面（外圈加量）
const CORE_R = 0.6 // 旋臂起始半径
const MAX_R = 7.5 // 旋臂末端半径
const WINDING = 0.55 // 缠绕紧密度（越大臂越紧）

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

// 自然恒星色分布（白色主导）
function stellarColor(): THREE.Color {
  const r = Math.random()
  if (r < 0.60) return new THREE.Color('#f6f8ff') // 白（主导）
  if (r < 0.68) return new THREE.Color('#b0c0ff') // 蓝（少量）
  if (r < 0.83) return new THREE.Color('#ffe8c8') // 黄白
  if (r < 0.93) return new THREE.Color('#ffb060') // 橙
  return new THREE.Color('#ff6840')                 // 红
}

// Box-Muller Gaussian
function gauss(mean: number, std: number): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return mean + std * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// ============================================================
// 组件
// ============================================================
export default function SpiralArms({ rotate = true }: { rotate?: boolean }) {
  const armsRef = useRef<THREE.Points>(null)
  const diskRef = useRef<THREE.Points>(null)

  // 共享色标
  const cWarm = useMemo(() => new THREE.Color('#ffe0c0'), [])
  const cWhite = useMemo(() => new THREE.Color('#f8f4ff'), [])
  const cBlue = useMemo(() => new THREE.Color('#b8c8ff'), [])

  // ---- 旋臂粒子 ----
  const armData = useMemo(() => {
    const totalParticles = ARM_COUNT * STRANDS_PER_ARM * PARTICLES_PER_STRAND
    const pos = new Float32Array(totalParticles * 3)
    const col = new Float32Array(totalParticles * 3)

    let idx = 0

    for (let arm = 0; arm < ARM_COUNT; arm++) {
      const armBase = (arm / ARM_COUNT) * Math.PI * 2

      for (let strand = 0; strand < STRANDS_PER_ARM; strand++) {
        // 每束有微小角度偏移和宽度变化
        const strandOffset = gauss(0, 0.12)
        const strandWidth = 0.28 + Math.random() * 0.24

        for (let i = 0; i < PARTICLES_PER_STRAND; i++) {
          // 径向偏向内圈（平方压缩 → 内密外疏）
          const t = Math.pow(i / PARTICLES_PER_STRAND, 2.2)

          // 半径：接近末端时加入不规则扰动
          const baseR = CORE_R + t * (MAX_R - CORE_R)
          const r = baseR + gauss(0, 0.2 * t) // 半径方向噪声

          // 对数螺旋：θ = ln(r/r₀) / b
          const spiralTheta = Math.log(Math.max(r, 0.01) / CORE_R) / WINDING
          const angle = armBase + spiralTheta + strandOffset

          // 垂直臂方向的散射（加粗，随半径递增）
          const scatter = gauss(0, strandWidth + t * 1.0)

          // 添加随机团块：部分粒子聚拢
          const clumping = Math.random() < 0.12 ? gauss(0, 0.3) : 0

          const finalAngle = angle + (scatter + clumping) / Math.max(r, 0.1)
          const finalR = Math.max(0.1, r + gauss(0, 0.12))

          const height = gauss(0, 0.06 + t * 0.04)

          pos[idx * 3] = Math.cos(finalAngle) * finalR
          pos[idx * 3 + 1] = height
          pos[idx * 3 + 2] = Math.sin(finalAngle) * finalR

          // 颜色：70% 跟随梯度 + 30% 随机恒星色
          let c: THREE.Color
          if (Math.random() < 0.3) {
            c = stellarColor()
          } else {
            if (t < 0.2) c = cWarm.clone().lerp(cWhite, t / 0.2)
            else if (t < 0.6) c = cWhite.clone().lerp(cBlue, (t - 0.2) / 0.4)
            else c = cBlue.clone()
          }

          const bv = 0.25 + Math.random() * 0.75
          col[idx * 3] = c.r * bv
          col[idx * 3 + 1] = c.g * bv
          col[idx * 3 + 2] = c.b * bv

          idx++
        }
      }
    }

    return { pos, col }
  }, [])

  // ---- 稀疏盘面（臂间弥漫星场） ----
  const diskData = useMemo(() => {
    const pos = new Float32Array(DISK_PARTICLES * 3)
    const col = new Float32Array(DISK_PARTICLES * 3)

    for (let i = 0; i < DISK_PARTICLES; i++) {
      // 指数盘，加大尺度 → 外圈更多粒子
      const r = -1.55 * Math.log(1 - Math.random() * 0.997)
      const angle = rand(0, Math.PI * 2)
      const height = gauss(0, 0.07)

      pos[i * 3] = Math.cos(angle) * r
      pos[i * 3 + 1] = height
      pos[i * 3 + 2] = Math.sin(angle) * r

      // 颜色：70% 跟随梯度 + 30% 随机恒星色
      const t = Math.min(r / MAX_R, 1)
      let c: THREE.Color
      if (Math.random() < 0.3) {
        c = stellarColor()
      } else {
        if (t < 0.2) c = cWarm.clone().lerp(cWhite, t / 0.2)
        else if (t < 0.6) c = cWhite.clone().lerp(cBlue, (t - 0.2) / 0.4)
        else c = cBlue.clone()
      }
      // 盘星略暗于臂星
      const bv = 0.15 + Math.random() * 0.55
      col[i * 3] = c.r * bv
      col[i * 3 + 1] = c.g * bv
      col[i * 3 + 2] = c.b * bv
    }

    return { pos, col }
  }, [])

  useFrame(() => {
    if (!rotate) return
    if (armsRef.current) armsRef.current.rotation.y += 0.00035
    if (diskRef.current) diskRef.current.rotation.y += 0.00035
  })

  return (
    <group>
      {/* 旋臂粒子 */}
      <points ref={armsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[armData.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[armData.col, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={vert}
          fragmentShader={frag}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 臂间稀疏盘面 */}
      <points ref={diskRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[diskData.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[diskData.col, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={vert}
          fragmentShader={frag}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}
