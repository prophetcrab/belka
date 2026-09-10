import { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rand, stellarColor, spriteTex32, glowTex128 } from './utils'

const W = 1024
const H = 512
const BASE = '#061024'

/**
 * 生成纯色彩渐变纹理（不含星星）。
 * 星星拆到 StarField 组件用 3D 粒子渲染，避免等距矩形投影拉伸。
 */
function generateBgTexture(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = BASE
  ctx.fillRect(0, 0, W, H)

  // 暗紫区
  const g1 = ctx.createRadialGradient(W * 0.22, H * 0.32, 0, W * 0.28, H * 0.36, W * 0.5)
  g1.addColorStop(0, 'rgba(50, 24, 85, 0.78)')
  g1.addColorStop(0.3, 'rgba(28, 12, 52, 0.45)')
  g1.addColorStop(0.6, 'rgba(10, 5, 20, 0.14)')
  g1.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, W, H)

  // 暗蓝区
  const g2 = ctx.createRadialGradient(W * 0.74, H * 0.55, 0, W * 0.62, H * 0.48, W * 0.48)
  g2.addColorStop(0, 'rgba(12, 30, 72, 0.72)')
  g2.addColorStop(0.3, 'rgba(6, 16, 42, 0.38)')
  g2.addColorStop(0.6, 'rgba(3, 6, 16, 0.11)')
  g2.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, W, H)

  // 暗青区
  const g3 = ctx.createRadialGradient(W * 0.5, H * 0.74, 0, W * 0.5, H * 0.58, W * 0.44)
  g3.addColorStop(0, 'rgba(6, 36, 52, 0.55)')
  g3.addColorStop(0.45, 'rgba(3, 18, 28, 0.24)')
  g3.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g3
  ctx.fillRect(0, 0, W, H)

  // 暖色带
  const g4 = ctx.createRadialGradient(W * 0.46, H * 0.2, 0, W * 0.48, H * 0.26, W * 0.4)
  g4.addColorStop(0, 'rgba(35, 20, 10, 0.52)')
  g4.addColorStop(0.45, 'rgba(16, 9, 4, 0.22)')
  g4.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g4
  ctx.fillRect(0, 0, W, H)

  // 边缘纯色条（消除接缝）
  ctx.fillStyle = BASE
  ctx.fillRect(0, 0, 4, H)
  ctx.fillRect(W - 4, 0, 4, H)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

/** 天空球 —— 纯色彩渐变背景 + 伴星系 */
export default function SkySphere() {
  const texture = useMemo(() => generateBgTexture(), [])

  return (
    <>
      <mesh>
        <sphereGeometry args={[45, 64, 32]} />
        <meshBasicMaterial map={texture} side={THREE.BackSide} />
      </mesh>
      <CompanionGalaxies />
    </>
  )
}

// ============================================================
// 伴星系 —— 设定"五伴星"：帝国夜空肉眼可见的大/中/小麦哲伦云级伴星系，
// 国徽"五伴星"图案的出处
// ============================================================
const COMPANIONS: { pos: [number, number, number]; scale: [number, number]; rot: number; color: string; opacity: number }[] = [
  { pos: [-22, 17, -22], scale: [7, 2.6], rot: 0.5, color: '#c9d6ff', opacity: 0.32 },   // 大麦哲伦云级（高处，旋转视角可见）
  { pos: [30, 6, -18], scale: [4.5, 1.9], rot: -0.4, color: '#d8e2ff', opacity: 0.26 },  // 低仰角，默认视角画面右上可瞥见
  { pos: [6, 22, -29], scale: [3, 1.4], rot: 0.9, color: '#e0d4ff', opacity: 0.2 },      // 小
]

export function CompanionGalaxies() {
  const tex = useMemo(() => glowTex128(), [])
  const mats = useMemo(() => COMPANIONS.map(c => ({
    body: new THREE.SpriteMaterial({ map: tex, color: c.color, transparent: true, opacity: c.opacity, depthWrite: false, blending: THREE.AdditiveBlending, rotation: c.rot }),
    core: new THREE.SpriteMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: Math.min(c.opacity * 1.8, 0.6), depthWrite: false, blending: THREE.AdditiveBlending }),
  })), [tex])
  useEffect(() => () => { mats.forEach(m => { m.body.dispose(); m.core.dispose() }) }, [mats])

  return (
    <group>
      {COMPANIONS.map((c, i) => (
        <group key={i} position={c.pos}>
          {/* 倾斜的椭圆星系盘 */}
          <sprite scale={[c.scale[0], c.scale[1], 1]} material={mats[i].body} />
          {/* 明亮核球 */}
          <sprite scale={[0.55, 0.4, 1]} material={mats[i].core} />
        </group>
      ))}
    </group>
  )
}

// ============================================================
// 星体粒子层 —— 3D Points 渲染，无论投影永远正圆
// ============================================================

/** 在球壳上随机分布指定数量的点 */
function shellPoints(count: number, minR: number, maxR: number): Float32Array {
  const arr = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const theta = rand(0, Math.PI * 2)
    const phi = Math.acos(rand(-1, 1))
    const r = rand(minR, maxR)
    arr[i * 3] = Math.cos(theta) * Math.sin(phi) * r
    arr[i * 3 + 1] = Math.sin(theta) * Math.sin(phi) * r
    arr[i * 3 + 2] = Math.cos(phi) * r
  }
  return arr
}

/** 星体粒子 —— 三层球壳分布，柔光圆纹理 */
export function StarField() {
  const dimPos = useMemo(() => shellPoints(800, 25, 38), [])
  const coldPos = useMemo(() => shellPoints(800, 28, 40), [])
  const warmPos = useMemo(() => shellPoints(200, 26, 38), [])
  const spriteTex = useMemo(() => spriteTex32(), [])

  return (
    <>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dimPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.5}
          map={spriteTex}
          color="#b4c3e6"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.55}
          sizeAttenuation
        />
      </points>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[coldPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.45}
          map={spriteTex}
          color="#c8d4ff"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.7}
          sizeAttenuation
        />
      </points>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[warmPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.5}
          map={spriteTex}
          color="#ffe0c0"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.6}
          sizeAttenuation
        />
      </points>
    </>
  )
}

// ============================================================
// 亮星闪烁层 —— ShaderMaterial，每颗星独立相位缓慢闪烁
// ============================================================

const twinkleVert = /* glsl */ `
  attribute float aPhase;
  attribute vec3 aColor;
  varying float vPhase;
  varying vec3 vColor;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 2.0 * (35.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
    vPhase = aPhase;
    vColor = aColor;
  }
`

const twinkleFrag = /* glsl */ `
  uniform float uTime;
  varying float vPhase;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = 1.0 - smoothstep(0.0, 0.5, d);
    alpha = pow(alpha, 0.6);

    // 呼吸式明灭：周期约 30-60 秒
    float slow = uTime * 0.08 + vPhase;
    float breathe = sin(slow) * 0.5 + 0.5;
    float twinkle = 0.5 + 0.8 * breathe;

    alpha *= twinkle;
    if (alpha < 0.015) discard;

    gl_FragColor = vec4(vColor, alpha);
  }
`

const BRIGHT_COUNT = 350

export function BrightStars() {
  const meshRef = useRef<THREE.Points>(null)

  const { positions, colors, phases } = useMemo(() => {
    const pos = new Float32Array(BRIGHT_COUNT * 3)
    const col = new Float32Array(BRIGHT_COUNT * 3)
    const ph = new Float32Array(BRIGHT_COUNT)

    for (let i = 0; i < BRIGHT_COUNT; i++) {
      // 60% 在星系盘面内，40% 在背景球壳
      if (i < 150) {
        // 盘面星：圆盘分布
        const r = -1.5 * Math.log(1 - Math.random() * 0.995)
        const angle = rand(0, Math.PI * 2)
        pos[i * 3] = Math.cos(angle) * r
        pos[i * 3 + 1] = rand(-0.3, 0.3)
        pos[i * 3 + 2] = Math.sin(angle) * r
      } else {
        // 背景球壳星
        const theta = rand(0, Math.PI * 2)
        const phi = Math.acos(rand(-1, 1))
        const r = rand(28, 40)
        pos[i * 3] = Math.cos(theta) * Math.sin(phi) * r
        pos[i * 3 + 1] = Math.sin(theta) * Math.sin(phi) * r
        pos[i * 3 + 2] = Math.cos(phi) * r
      }

      const c = stellarColor()
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      ph[i] = rand(0, Math.PI * 2)
    }
    return { positions: pos, colors: col, phases: ph }
  }, [])

  useFrame((state) => {
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.ShaderMaterial
      mat.uniforms.uTime.value = state.clock.getElapsedTime()
    }
  })

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={{ uTime: { value: 0 } }}
        vertexShader={twinkleVert}
        fragmentShader={twinkleFrag}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
