import { useMemo, useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rand, stellarColor, spriteTex32, glowTex128 } from './utils'

/** 天空球 —— 真实银河全景图（等距圆柱投影）+ 伴星系。
 *  纹理来源: Solar System Scope, CC BY 4.0, https://www.solarsystemscope.com/textures/
 *  color 做轻微冷色压暗，防止银河带过度吃 Bloom。
 *  注意：必须等纹理就绪后再挂载 mesh——若先以无 map 材质渲染、再补挂 map，
 *  材质着色程序不会重编译，只会渲染出 tint 纯色（灰底 bug） */
export default function SkySphere() {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    new THREE.TextureLoader().load(
      '/textures/milkyway.jpg',
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.wrapS = THREE.RepeatWrapping
        setTexture(t)
      },
      undefined,
      () => { setFailed(true); console.error('银河全景图加载失败，退回纯色天空球') },
    )
  }, [])

  return (
    <>
      {texture ? (
        // 天空球初始旋转：把全景图的银河亮带转入默认相机视野（相机固定，只有这里能决定背景构图）
        <group rotation={[0.45, 5.0, 0]}>
          {/* 基础层：冷色压暗的银河全景 */}
          <mesh>
            <sphereGeometry args={[45, 64, 32]} />
            <meshBasicMaterial map={texture} color="#76829c" side={THREE.BackSide} />
          </mesh>
          {/* 尘埃云增亮层：加法混合只提亮云气亮部，黑底保持深空感（须等纹理就绪，否则平铺灰底） */}
          <mesh>
            <sphereGeometry args={[44.5, 64, 32]} />
            <meshBasicMaterial
              map={texture}
              color="#8496c0"
              transparent
              opacity={0.7}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.BackSide}
            />
          </mesh>
        </group>
      ) : failed ? (
        <mesh>
          <sphereGeometry args={[45, 64, 32]} />
          <meshBasicMaterial color="#061024" side={THREE.BackSide} />
        </mesh>
      ) : null}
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
