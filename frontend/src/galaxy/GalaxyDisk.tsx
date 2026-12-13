import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getCatalogue, DISK_WIDTH } from './starField'
import { bakeDiffuseMap, createDiffuseMap } from './diffuseMap'
import { createGasVolume, HALF_HEIGHT } from './gasVolume'
import { coreVertex, coreFragment, diskVertex, diskFragment, starVertex, starFragment } from './diskShaders'

const material = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }

/** 局部 XZ 盘面。只负责光学渲染，旋转由外层统一驱动，编辑器保持静止。 */
export default function GalaxyDisk({ light = 1, animate = true }: { light?: number; animate?: boolean }) {
  const canvas = useThree(s => s.gl.domElement)
  const stars = getCatalogue()
  const diffuse = useMemo(createDiffuseMap, [])
  const gas = useMemo(createGasVolume, [])
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
  const dirty = useRef(true)
  const uniforms = useMemo(() => ({
    uDiffuse: { value: diffuse.texture }, uGas: { value: gas },
    uView: { value: new THREE.Vector4(1, 0, 1, 0) },
  }), [diffuse, gas])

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
    const distance = camera.position.length()
    // R3F 会浅拷贝 uniform 包装对象，三个材质共享同一个向量值。
    const view = uniforms.uView.value
    view.y = 1 - THREE.MathUtils.smoothstep(distance, 3, 15)
    view.z = THREE.MathUtils.clamp(size.height * camera.zoom * gl.getPixelRatio() / 900, 0.46, 2.4)
    if (animate && !reducedMotion.matches) {
      view.w = (view.w + Math.min(delta, 0.1) * 0.068) % (Math.PI * 2)
    }
    view.x = THREE.MathUtils.damp(view.x, light, 6, delta)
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
    </>
  )
}
