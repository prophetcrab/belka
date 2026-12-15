import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createGasVolume } from './gasVolume'
import { association, getSky, tide } from './skyField'
import { skyVertex, skyFragment, fieldVertex, fieldFragment, galaxyVertex, galaxyFragment } from './skyShaders'

// 使天球的 -Z 方向与首页取景一致，仅定义初始朝向，随后天球在世界坐标系内静止。
const inclination = -Math.atan2(10.8, 15.6)
const insideDisk = { INSIDE_DISK: 1 }
const outsideDisk = {}
const starlight = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }

/** 缓存当前视野。潮汐尾与伴星系处在同一深度，缩放镜头时也要更新视差。 */
function Nebula({ cloud, defines }: { cloud: THREE.Data3DTexture; defines: Record<string, number> }) {
  const canvas = useThree(s => s.gl.domElement)
  const sky = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      defines,
      uniforms: {
        uCloud: { value: cloud },
        uAssociation: { value: new THREE.Vector3(...association) },
        uSource: { value: new THREE.Vector3(...tide.center) },
        uNurseries: { value: tide.nurseries.map(k => new THREE.Vector4(...k)) },
      },
      side: THREE.BackSide, depthWrite: false,
      vertexShader: skyVertex, fragmentShader: skyFragment,
    })
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), material)
    mesh.rotation.x = inclination
    mesh.updateMatrixWorld()
    return {
      mesh, target: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType }),
      eye: new THREE.Vector3(), rotation: new THREE.Quaternion(),
      projection: new THREE.Matrix4(), size: new THREE.Vector2(), dirty: true,
    }
  }, [cloud, defines])

  useEffect(() => {
    const invalidate = () => { sky.dirty = true }
    canvas.addEventListener('webglcontextrestored', invalidate)
    return () => {
      canvas.removeEventListener('webglcontextrestored', invalidate)
      sky.mesh.geometry.dispose()
      sky.mesh.material.dispose()
      sky.target.dispose()
      invalidate()
    }
  }, [canvas, sky])

  useFrame(({ gl, camera }) => {
    const { target, eye, rotation, projection, size } = sky
    gl.getDrawingBufferSize(size)
    // 限制大屏离屏纹理的显存占用，恒星和星系仍使用实际绘图分辨率。
    size.multiplyScalar(Math.min(1, 2048 / Math.max(size.x, size.y))).round()
    if (!sky.dirty && target.width === size.x && target.height === size.y &&
        projection.equals(camera.projectionMatrix) && eye.distanceToSquared(camera.position) < 1e-6 &&
        rotation.angleTo(camera.quaternion) < 0.00001) return
    const previous = gl.getRenderTarget()
    try {
      target.setSize(size.x, size.y)
      gl.setRenderTarget(target)
      gl.render(sky.mesh, camera)
      eye.copy(camera.position)
      rotation.copy(camera.quaternion)
      projection.copy(camera.projectionMatrix)
      sky.dirty = false
    } finally {
      gl.setRenderTarget(previous)
    }
  })
  return <primitive attach="background" object={sky.target.texture} />
}

export default function SkySphere({ local = false }: { local?: boolean }) {
  const { stars, galaxies } = getSky()
  const defines = local ? insideDisk : outsideDisk
  const nebula = useMemo(() => ({ uCloud: { value: createGasVolume() } }), [])
  const field = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 } }), [])
  const galaxy = useMemo(() => ({ ...nebula, uViewport: { value: new THREE.Vector2() } }), [nebula])
  const material = useRef<THREE.ShaderMaterial>(null)
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
  useEffect(() => () => nebula.uCloud.value.dispose(), [nebula])

  useFrame(({ gl, size }, dt) => {
    if (!material.current) return
    const u = material.current.uniforms
    const scale = local ? THREE.MathUtils.clamp(size.height / 850, 0.74, 1) : 1
    u.uDpr.value = gl.getPixelRatio() * scale
    gl.getDrawingBufferSize(galaxy.uViewport.value)
    if (!local && !reducedMotion.matches) u.uTime.value += Math.min(dt, 0.1)
  })

  return (
    <>
      <Nebula cloud={nebula.uCloud.value} defines={defines} />
      {/* 四边形按边缘裁剪。转动镜头时，星系中心离开画面后仍能看到外围星光。 */}
      <mesh rotation={[inclination, 0, 0]} renderOrder={-1} frustumCulled={false}>
        <instancedBufferGeometry instanceCount={galaxies.position.length / 3}>
          <bufferAttribute attach="index" args={[indices, 1]} />
          <bufferAttribute attach="attributes-position" args={[quad, 3]} />
          <instancedBufferAttribute attach="attributes-aCenter" args={[galaxies.position, 3]} />
          <instancedBufferAttribute attach="attributes-aColor" args={[galaxies.color, 3]} />
          <instancedBufferAttribute attach="attributes-aShape" args={[galaxies.shape, 3]} />
        </instancedBufferGeometry>
        <shaderMaterial {...starlight} uniforms={galaxy} defines={defines}
          vertexShader={galaxyVertex} fragmentShader={galaxyFragment} />
      </mesh>
      <points rotation={[inclination, 0, 0]} renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars.position, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[stars.color, 3]} />
          <bufferAttribute attach="attributes-aShape" args={[stars.shape, 3]} />
        </bufferGeometry>
        <shaderMaterial {...starlight} ref={material} uniforms={field} defines={defines}
          vertexShader={fieldVertex} fragmentShader={fieldFragment} />
      </points>
    </>
  )
}

const quad = new Float32Array([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0])
const indices = new Uint16Array([0,1,2, 0,2,3])
