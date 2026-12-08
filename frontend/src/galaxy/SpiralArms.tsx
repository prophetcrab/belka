import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rand, stellarColorWarm, stellarColor, glowTex128, spikeTex128 } from './utils'

// ============================================================
// 着色器：aColor + aSize（粒子大小动态范围：微星为主，极少数亮星）
// ============================================================
const vert = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // 上限钳制：镜头贴近时单点会膨胀到十几像素，数万颗叠加会拖垮填充率
    gl_PointSize = clamp(aSize * (35.0 / -mv.z), 1.0, 12.0);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
  }
`

// 臂/盘粒子：程序化柔光圆
const fragSoft = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = 1.0 - smoothstep(0.0, 0.5, d);
    alpha = pow(alpha, 0.55);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`

// 贴图粒子（HII 星云 / 英雄亮星）
const fragTex = /* glsl */ `
  uniform sampler2D uMap;
  varying vec3 vColor;
  void main() {
    float a = texture2D(uMap, gl_PointCoord).a;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`

// 盘面雾盘：径向衰减的柔光平面，暖芯冷缘
const hazeVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const hazeFrag = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float alpha = pow(max(1.0 - d, 0.0), 2.6);
    vec3 col = mix(vec3(1.0, 0.9, 0.78), vec3(0.6, 0.7, 0.92), smoothstep(0.12, 0.95, d));
    gl_FragColor = vec4(col, alpha * 0.12);
  }
`

// ============================================================
// 参数
// ============================================================
const ARM_COUNT = 4
const STRANDS_PER_ARM = 6 // 每臂多条子束 → 不规则边缘 + 加粗
const PARTICLES_PER_STRAND = 350 // 每束粒子数（总臂粒子数不变）
const DISK_PARTICLES = 150000 // 臂间盘面（提高密度换更细的颗粒；单颗亮度同比压暗）
const CORE_R = 0.6 // 旋臂起始半径
const MAX_R = 7.5 // 旋臂末端半径
const WINDING = 0.55 // 缠绕紧密度（越大臂越紧）
const HII_COUNT = 96 // 恒星形成区粒子数（约 32 簇 × 3）
const HERO_COUNT = 16 // 十字衍射英雄星数量

// Box-Muller Gaussian
function gauss(mean: number, std: number): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return mean + std * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** 对数螺旋角度（供旋臂 / HII 区 / 英雄星共用同一几何） */
function spiralAngle(armBase: number, r: number): number {
  return armBase + Math.log(Math.max(r, 0.01) / CORE_R) / WINDING
}

/** 粒子大小：幂律分布 —— 大量微星 + 少量亮星 + 极少数英雄星。
 *  粒径比原来大 ~1.35 倍：盘粒子数 ×3.6 之后单颗亮度被压到 26%，
 *  而软边精灵的「可见半径」随亮度一起缩，必须靠粒径补回来。 */
function particleSize(): number {
  const s = Math.random()
  if (s < 0.985) return 0.95 + Math.random() * 1.2
  if (s < 0.999) return 2.4 + Math.random() * 1.8
  return 4.6 + Math.random() * 2.0
}

// ============================================================
// 组件
// ============================================================
export default function SpiralArms({ rotate = true }: { rotate?: boolean }) {
  const armsRef = useRef<THREE.Points>(null)
  const diskRef = useRef<THREE.Points>(null)
  const hiiRef = useRef<THREE.Points>(null)
  const heroRef = useRef<THREE.Points>(null)

  const hiiTex = useMemo(() => glowTex128(), [])
  const spikeTex = useMemo(() => spikeTex128(), [])

  // 色温标尺：金核 → 暖白 → 纯白 → 蓝 → 深蓝臂尖
  const { cGold, cWarm, cWhite, cBlue, cDeepBlue } = useMemo(() => ({
    cGold: new THREE.Color('#ffdcae'),
    cWarm: new THREE.Color('#ffeedd'),
    cWhite: new THREE.Color('#f8f6ff'),
    cBlue: new THREE.Color('#b9c9ff'),
    cDeepBlue: new THREE.Color('#93a8ff'),
  }), [])

  /** 半径参数 t → 梯度色（30% 概率随机恒星色制造杂色） */
  const gradientColor = (t: number) => {
    if (Math.random() < 0.3) return stellarColorWarm()
    if (t < 0.22) return cGold.clone().lerp(cWarm, t / 0.22)
    if (t < 0.5) return cWarm.clone().lerp(cWhite, (t - 0.22) / 0.28)
    if (t < 0.78) return cWhite.clone().lerp(cBlue, (t - 0.5) / 0.28)
    return cBlue.clone().lerp(cDeepBlue, (t - 0.78) / 0.22)
  }

  // ---- 旋臂粒子 ----
  const armData = useMemo(() => {
    const totalParticles = ARM_COUNT * STRANDS_PER_ARM * PARTICLES_PER_STRAND
    const pos = new Float32Array(totalParticles * 3)
    const col = new Float32Array(totalParticles * 3)
    const size = new Float32Array(totalParticles)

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

          const angle = spiralAngle(armBase, r) + strandOffset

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

          const c = gradientColor(t)
          const bv = 0.45 + Math.random() * 0.85
          col[idx * 3] = c.r * bv
          col[idx * 3 + 1] = c.g * bv
          col[idx * 3 + 2] = c.b * bv
          size[idx] = particleSize()

          idx++
        }
      }
    }

    return { pos, col, size }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- 稀疏盘面（臂间弥漫星场） ----
  const diskData = useMemo(() => {
    const pos = new Float32Array(DISK_PARTICLES * 3)
    const col = new Float32Array(DISK_PARTICLES * 3)
    const size = new Float32Array(DISK_PARTICLES)

    for (let i = 0; i < DISK_PARTICLES; i++) {
      // 指数盘，加大尺度 → 外圈更多粒子
      const r = -1.55 * Math.log(1 - Math.random() * 0.997)
      const angle = rand(0, Math.PI * 2)
      const height = gauss(0, 0.07)

      pos[i * 3] = Math.cos(angle) * r
      pos[i * 3 + 1] = height
      pos[i * 3 + 2] = Math.sin(angle) * r

      const t = Math.min(r / MAX_R, 1)
      const c = gradientColor(t)
      // 盘星略暗于臂星
      const bv = (0.32 + Math.random() * 0.72) * 0.26
      col[i * 3] = c.r * bv
      col[i * 3 + 1] = c.g * bv
      col[i * 3 + 2] = c.b * bv
      size[i] = particleSize()
    }

    return { pos, col, size }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- 恒星形成区（HII）：粉红星云节点，沿臂中外段成簇分布 ----
  const hiiData = useMemo(() => {
    const pos = new Float32Array(HII_COUNT * 3)
    const col = new Float32Array(HII_COUNT * 3)
    const size = new Float32Array(HII_COUNT)
    const pinks = ['#ff7bac', '#ff9dc0', '#e8639a', '#ff6f9c'].map(c => new THREE.Color(c))

    for (let i = 0; i < HII_COUNT; i++) {
      const arm = i % ARM_COUNT
      const armBase = (arm / ARM_COUNT) * Math.PI * 2
      // 集中在臂的中外段（恒星形成主要发生区），每 3 个粒子成一簇
      const clusterT = 0.3 + Math.random() * 0.6
      const t = i % 3 === 0 ? clusterT : clusterT + gauss(0, 0.02)
      const r = CORE_R + t * (MAX_R - CORE_R) + gauss(0, 0.15)
      const angle = spiralAngle(armBase, r) + (i % 3 === 0 ? gauss(0, 0.04) : gauss(0, 0.015))

      pos[i * 3] = Math.cos(angle) * r
      pos[i * 3 + 1] = gauss(0, 0.04)
      pos[i * 3 + 2] = Math.sin(angle) * r

      const c = pinks[(i >> 2) % pinks.length]
      const bv = (i % 3 === 0 ? 0.75 : 0.45) + Math.random() * 0.25
      col[i * 3] = c.r * bv
      col[i * 3 + 1] = c.g * bv
      col[i * 3 + 2] = c.b * bv
      // 簇头是大光斑，簇内两粒是小心斑
      size[i] = i % 3 === 0 ? 4.5 + Math.random() * 2.5 : 1.8 + Math.random() * 1.6
    }

    return { pos, col, size }
  }, [])

  // ---- 英雄亮星：带十字衍射光芒，散布于旋臂 ----
  const heroData = useMemo(() => {
    const pos = new Float32Array(HERO_COUNT * 3)
    const col = new Float32Array(HERO_COUNT * 3)
    const size = new Float32Array(HERO_COUNT)

    for (let i = 0; i < HERO_COUNT; i++) {
      const arm = i % ARM_COUNT
      const armBase = (arm / ARM_COUNT) * Math.PI * 2
      const t = 0.15 + Math.random() * 0.8
      const r = CORE_R + t * (MAX_R - CORE_R) + gauss(0, 0.18)
      const angle = spiralAngle(armBase, r) + gauss(0, 0.05)

      pos[i * 3] = Math.cos(angle) * r
      pos[i * 3 + 1] = gauss(0, 0.05)
      pos[i * 3 + 2] = Math.sin(angle) * r

      const c = stellarColor()
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      size[i] = 2.2 + Math.random() * 1.4
    }

    return { pos, col, size }
  }, [])

  useEffect(() => () => {
    hiiTex.dispose()
    spikeTex.dispose()
  }, [hiiTex, spikeTex])

  useFrame(() => {
    if (!rotate) return
    if (armsRef.current) armsRef.current.rotation.y += 0.00035
    if (diskRef.current) diskRef.current.rotation.y += 0.00035
    if (hiiRef.current) hiiRef.current.rotation.y += 0.00035
    if (heroRef.current) heroRef.current.rotation.y += 0.00035
  })

  return (
    <group>
      {/* 盘面雾盘：暖芯冷缘的柔和辉光，把旋臂粘合成乳白色星盘 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={2}>
        <circleGeometry args={[8.4, 64]} />
        <shaderMaterial
          vertexShader={hazeVert}
          fragmentShader={hazeFrag}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* 旋臂粒子 */}
      <points ref={armsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[armData.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[armData.col, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[armData.size, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={vert}
          fragmentShader={fragSoft}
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
          <bufferAttribute attach="attributes-aSize" args={[diskData.size, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={vert}
          fragmentShader={fragSoft}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 恒星形成区：粉红 HII 星云节点 */}
      <points ref={hiiRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[hiiData.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[hiiData.col, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[hiiData.size, 1]} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={{ uMap: { value: hiiTex } }}
          vertexShader={vert}
          fragmentShader={fragTex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 英雄亮星：十字衍射光芒 */}
      <points ref={heroRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[heroData.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[heroData.col, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[heroData.size, 1]} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={{ uMap: { value: spikeTex } }}
          vertexShader={vert}
          fragmentShader={fragTex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

