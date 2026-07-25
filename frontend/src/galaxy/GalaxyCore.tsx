import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// ============================================================
// 柔光圆粒子着色器（核球专用）
// ============================================================
const bulgeVert = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 1.6 * (35.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
  }
`

const bulgeFrag = /* glsl */ `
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
const BULGE = 5000 // 核球粒子（减少）
const HALO = 1500 // 外层过渡粒子
const FLAT = 0.2 // Y 轴压扁比

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

// 指数衰减椭球分布
function bulgePoints(count: number, maxR: number): { pos: Float32Array; col: Float32Array } {
  const pos = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)

  const white = new THREE.Color('#ffffff')
  const cream = new THREE.Color('#fff6ea')
  const warm = new THREE.Color('#ffe0b8')
  const gold = new THREE.Color('#ffb347')
  const orange = new THREE.Color('#ff8c42')

  for (let i = 0; i < count; i++) {
    // 指数衰减：中心极度密集
    const r = -0.45 * Math.log(1 - Math.random() * 0.998)
    const theta = rand(0, Math.PI * 2)
    const phi = Math.acos(rand(-1, 1))
    pos[i * 3] = Math.cos(theta) * Math.sin(phi) * r
    pos[i * 3 + 1] = Math.cos(phi) * r * FLAT
    pos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r

    // 颜色渐变
    const t = Math.min(r / maxR, 1)
    let c: THREE.Color
    if (t < 0.1) c = white.clone().lerp(cream, t / 0.1)
    else if (t < 0.3) c = cream.clone().lerp(warm, (t - 0.1) / 0.2)
    else if (t < 0.6) c = warm.clone().lerp(gold, (t - 0.3) / 0.3)
    else c = gold.clone().lerp(orange, (t - 0.6) / 0.4)

    const bv = 0.7 + Math.random() * 0.3
    col[i * 3] = c.r * bv
    col[i * 3 + 1] = c.g * bv
    col[i * 3 + 2] = c.b * bv
  }
  return { pos, col }
}

// ============================================================
// 辉光 Sprite 纹理
// ============================================================
let _glowTex: THREE.Texture | null = null

function glowTexture(): THREE.Texture {
  if (_glowTex) return _glowTex
  const c = document.createElement('canvas')
  c.width = 128; c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.03, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.12, 'rgba(255,255,255,0.55)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.15)')
  g.addColorStop(0.6, 'rgba(255,255,255,0.02)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  _glowTex = new THREE.CanvasTexture(c)
  _glowTex.needsUpdate = true
  return _glowTex
}

// ============================================================
// GalaxyCore 组件
// ============================================================
export default function GalaxyCore({ rotate = true }: { rotate?: boolean }) {
  const coreRef = useRef<THREE.Mesh>(null)
  const bulgeRef = useRef<THREE.Points>(null)
  const haloRef = useRef<THREE.Points>(null)
  const gTex = useMemo(() => glowTexture(), [])

  const bulge = useMemo(() => bulgePoints(BULGE, 2.5), [])
  const halo = useMemo(() => bulgePoints(HALO, 4.5), [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (coreRef.current) {
      coreRef.current.scale.setScalar(1 + Math.sin(t * 2) * 0.05)
    }
    if (rotate) {
      if (bulgeRef.current) bulgeRef.current.rotation.y += 0.0006
      if (haloRef.current) haloRef.current.rotation.y += 0.0003
    }
  })

  return (
    <group>
      {/* ====== 第一层：中心黑洞/吸积盘亮点（加大） ====== */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.18, 32, 32]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* ====== 第二层：弥散辉光晕（Sprite 叠加） ====== */}
      {/* 紧致内光晕 —— 包裹黑洞区域的强光 */}
      <sprite scale={[0.9, 0.9, 1]}>
        <spriteMaterial map={gTex} color="#e8f0ff" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite scale={[1.6, 1.6, 1]}>
        <spriteMaterial map={gTex} color="#ffffff" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* 中距离过渡光晕 */}
      <sprite scale={[3.0, 3.0, 1]}>
        <spriteMaterial map={gTex} color="#ffe8cc" transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={gTex} color="#ffcc80" transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* 外层弥散光晕 */}
      <sprite scale={[8.5, 8.5, 1]}>
        <spriteMaterial map={gTex} color="#ffb74d" transparent opacity={0.035} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>

      {/* ====== 第三层：核球粒子群 ====== */}
      <points ref={bulgeRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[bulge.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[bulge.col, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={bulgeVert}
          fragmentShader={bulgeFrag}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* ====== 第四层：外层过渡粒子 ====== */}
      <points ref={haloRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[halo.pos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[halo.col, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={bulgeVert}
          fragmentShader={bulgeFrag}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}
