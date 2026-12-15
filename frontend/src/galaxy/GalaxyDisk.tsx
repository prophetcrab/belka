import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getCatalogue, DISK_WIDTH } from './starField'
import { makeSystems } from './stellarSystems'
import { systemVertex, systemFragment } from './systemShaders'
import { bakeDiffuseMap, createDiffuseMap } from './diffuseMap'
import { createGasVolume, HALF_HEIGHT } from './gasVolume'
import { coreVertex, coreFragment, diskVertex, diskFragment, starVertex, starFragment } from './diskShaders'

const material = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }

/** 局部 XZ 盘面。只负责光学渲染，旋转由外层统一驱动，编辑器保持静止。 */
export default function GalaxyDisk({ light = 1, animate = true, localView }: {
  light?: number
  animate?: boolean
  /** 盘内观察时，隐藏当前区域包围球内的星点。 */
  localView?: Pick<THREE.Sphere, 'center' | 'radius'>
}) {
  const canvas = useThree(s => s.gl.domElement)
  const stars = getCatalogue()
  const systems = useMemo(() => makeSystems(stars), [stars])
  const diffuse = useMemo(createDiffuseMap, [])
  const gas = useMemo(createGasVolume, [])
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
  const dirty = useRef(true)
  const uniforms = useMemo(() => {
    const exclude = new THREE.Vector4(0, 0, 0, 0)
    if (localView) {
      const { center, radius } = localView
      exclude.set(center.x, center.y, center.z, radius)
    }
    return {
      uDiffuse: { value: diffuse.texture }, uGas: { value: gas },
      uView: { value: new THREE.Vector4(1, 0, 1, 0) },
      uExclude: { value: exclude },
    }
  }, [diffuse, gas, localView])

  useEffect(() => {
    const markDirty = () => { dirty.current = true }
    canvas.addEventListener('webglcontextrestored', markDirty)
    return () => {
      canvas.removeEventListener('webglcontextrestored', markDirty)
      dirty.current = true
      diffuse.dispose()
      gas.dispose()
    }
  }, [canvas, diffuse, gas])

  useFrame(({ gl, camera, size }, delta) => {
    if (dirty.current) {
      bakeDiffuseMap(gl, diffuse)
      dirty.current = false
    }
    // R3F 会浅拷贝 uniform 包装对象，各材质共享同一个向量值。
    const view = uniforms.uView.value
    const distance = camera.position.length()
    const pixels = size.height * gl.getPixelRatio() / 900
    view.y = 1 - THREE.MathUtils.smoothstep(distance, 3, 15)
    if (localView) {
      // 盘内镜头按焦距调整光斑。靠近银心时只压低星盘曝光，保持远景亮度。
      const exposure = THREE.MathUtils.smoothstep(distance, 0.2, 2)
      view.x = light * THREE.MathUtils.lerp(0.17, 1, exposure)
      view.z = THREE.MathUtils.clamp(pixels * camera.projectionMatrix.elements[5] / 2.4, 0.28, 1.5)
    } else {
      view.x = THREE.MathUtils.damp(view.x, light, 6, delta)
      view.z = THREE.MathUtils.clamp(pixels * camera.zoom, 0.46, 2.4)
    }
    if (animate && !reducedMotion.matches) {
      view.w = (view.w + Math.min(delta, 0.1) * 0.068) % (Math.PI * 2)
    }
  })

  return (
    <>
      <mesh>
        <boxGeometry args={[DISK_WIDTH, HALF_HEIGHT * 2, DISK_WIDTH]} />
        <shaderMaterial {...material} vertexShader={diskVertex} fragmentShader={diskFragment}
          uniforms={uniforms} side={THREE.BackSide} />
      </mesh>
      <mesh>
        <planeGeometry args={[4, 4]} />
        <shaderMaterial {...material} vertexShader={coreVertex} fragmentShader={coreFragment} uniforms={uniforms} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars.position, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[stars.color, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[stars.size, 1]} />
          <bufferAttribute attach="attributes-aKind" args={[stars.kind, 1]} />
        </bufferGeometry>
        <shaderMaterial {...material} vertexShader={starVertex} fragmentShader={starFragment} uniforms={uniforms} />
      </points>
      {/* 预乘混合使星光叠加，只有黑洞暗影用 alpha 遮住后方光源。 */}
      <points renderOrder={1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[systems.position, 3]} />
          <bufferAttribute attach="attributes-aAxis" args={[systems.axis, 3]} />
          <bufferAttribute attach="attributes-aParams" args={[systems.params, 4]} />
        </bufferGeometry>
        <shaderMaterial transparent premultipliedAlpha depthWrite={false} uniforms={uniforms}
          vertexShader={systemVertex} fragmentShader={systemFragment} />
      </points>
    </>
  )
}
