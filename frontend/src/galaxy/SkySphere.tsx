import { useMemo, useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { glowTex128 } from './utils'
import { randomStream } from './starField'

/** 深空跟随相机平移，保留方向变化。缩放到极远处也不会穿过背景星壳。
 *  银河全景图来自 Solar System Scope (CC BY 4.0) https://www.solarsystemscope.com/textures/
 */
export default function SkySphere() {
  const group = useRef<THREE.Group>(null)
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    let active = true
    const map = new THREE.TextureLoader().load('/textures/milkyway.jpg', t => {
      if (!active) return
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = THREE.RepeatWrapping
      setTexture(t)
    }, undefined, () => { if (active) console.warn('银河全景图加载失败，使用背景星场') })
    return () => { active = false; map.dispose() }
  }, [])
  useFrame(({ camera }) => group.current?.position.copy(camera.position))

  return (
    <group ref={group}>
      {texture && (
        <mesh rotation={[0.45, 5.0, 0]} renderOrder={-2}>
          <sphereGeometry args={[55, 64, 32]} />
          <shaderMaterial side={THREE.BackSide} depthWrite={false} uniforms={{ uSky: { value: texture } }}
            vertexShader={`
              varying vec2 vUv;
              void main(){
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform sampler2D uSky;
              varying vec2 vUv;
              void main(){
                vec3 sky = texture2D(uSky, vUv).rgb;
                // 提起背景云气的暗部，同时柔化全景图中已曝光的亮星。
                vec3 tint = vec3(0.11,0.18,0.34) * pow(sky, vec3(0.72));
                gl_FragColor = vec4(tint + vec3(0.0014,0.0028,0.0065), 1.0);
              }
            `} />
        </mesh>
      )}
      <BackgroundStars />
      <CompanionGalaxies />
    </group>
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

function CompanionGalaxies() {
  const tex = useMemo(() => glowTex128(), [])
  return COMPANIONS.map((c, i) => (
    <group key={i} position={c.pos}>
      <sprite scale={[c.scale[0], c.scale[1], 1]}>
        <spriteMaterial map={tex} color={c.color} transparent opacity={c.opacity} rotation={c.rot}
          depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite scale={[0.55, 0.4, 1]}>
        <spriteMaterial map={tex} transparent opacity={c.opacity * 1.8}
          depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  ))
}

function skyPoints() {
  const count = 5000
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const phase = new Float32Array(count)
  const random = randomStream(420)
  const palette = ['#b4caf9', '#f0f3ff', '#8caefe', '#fdd7ac'].map(hex => new THREE.Color(hex))
  for (let i = 0; i < count; i++) {
    const theta = random() * Math.PI * 2
    const z = 2 * random() - 1
    const r = 46 * Math.sqrt(1 - z*z)
    position.set([r * Math.cos(theta), r * Math.sin(theta), z * 46], 3*i)
    const tint = palette[Math.floor(random() * palette.length)]
    const light = 0.07 + 0.68 * random() ** 4
    color.set([tint.r * light, tint.g * light, tint.b * light], 3*i)
    phase[i] = random() * Math.PI * 2
  }
  return { position, color, phase }
}

function BackgroundStars() {
  const stars = useMemo(skyPoints, [])
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 } }), [])
  useFrame(({ clock, gl }) => {
    if (!mat.current) return
    mat.current.uniforms.uTime.value = clock.elapsedTime
    mat.current.uniforms.uDpr.value = gl.getPixelRatio()
  })
  return (
    <points renderOrder={-1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[stars.position, 3]} />
        <bufferAttribute attach="attributes-aColor" args={[stars.color, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[stars.phase, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={mat} uniforms={uniforms} transparent blending={THREE.AdditiveBlending} depthWrite={false}
        vertexShader={`
          attribute vec3 aColor;
          attribute float aPhase;
          uniform float uDpr;
          uniform float uTime;
          varying vec3 vColor;
          void main(){
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (2.0 + 4.6 * aColor.g) * uDpr;
            vColor = aColor * (0.72 + 0.17 * sin(uTime * 0.27 + aPhase));
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          void main(){
            vec2 p = gl_PointCoord * 2.0 - 1.0;
            gl_FragColor = vec4(vColor, exp(-6.5 * dot(p,p)));
          }
        `}
      />
    </points>
  )
}
