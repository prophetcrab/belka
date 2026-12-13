import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

/** 偏移投影中心，给左侧导航留出空间，同时保持相机绕银心旋转，射线拾取沿用同一投影。 */
export default function CameraController({ topDown, onHeading }: {
  topDown: boolean
  onHeading: (radians: number) => void
}) {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const size = useThree(s => s.size)
  const saved = useRef(new THREE.Spherical())
  const current = useRef(new THREE.Spherical())
  const target = useRef(new THREE.Spherical())
  const transitioning = useRef(false)
  const offset = useRef(topDown ? 0 : 1)
  const previous = useRef(topDown)

  useLayoutEffect(() => {
    if (previous.current === topDown) return
    previous.current = topDown
    current.current.setFromVector3(camera.position)
    if (topDown) {
      saved.current.copy(current.current)
      target.current.set(22, 0.008, current.current.theta)
    } else {
      target.current.copy(saved.current)
      // 总是走最短的方位角弧线。
      const angle = target.current.theta - current.current.theta
      target.current.theta = current.current.theta + Math.atan2(Math.sin(angle), Math.cos(angle))
    }
    transitioning.current = true
  }, [camera, topDown])

  const compact = size.width <= 1000
  const shift = compact ? 0 : Math.min(238, size.width * 0.167)
  const setProjection = (weight: number) => {
    const aspect = size.width / size.height
    // 横屏需要给侧栏留白，窄屏和俯视模式下星盘尽量占满短边。
    camera.zoom = Math.min(1, aspect / (1 + (compact ? 0.18 : 0.64) * weight))
    camera.setViewOffset(size.width, size.height, -shift * weight, size.height * 0.058 * weight, size.width, size.height)
  }
  useLayoutEffect(() => {
    setProjection(offset.current)
    return () => { camera.zoom = 1; camera.clearViewOffset() }
  }, [camera, size.width, size.height])

  useFrame((_, dt) => {
    const weight = topDown ? 0 : 1
    const k = 1 - Math.exp(-6.8 * Math.min(dt, 0.1))
    if (offset.current !== weight) {
      offset.current = THREE.MathUtils.lerp(offset.current, weight, k)
      if (Math.abs(offset.current - weight) < 0.001) offset.current = weight
      setProjection(offset.current)
    }
    if (!transitioning.current) return
    const a = current.current, b = target.current
    a.radius += (b.radius - a.radius) * k
    a.phi += (b.phi - a.phi) * k
    a.theta += (b.theta - a.theta) * k
    if (Math.abs(a.radius - b.radius) + Math.abs(a.phi - b.phi) + Math.abs(a.theta - b.theta) < 0.004) {
      a.copy(b)
      transitioning.current = false
    }
    camera.position.setFromSpherical(a)
    camera.lookAt(0, 0, 0)
  })

  return <OrbitControls enablePan={false} minDistance={3} maxDistance={40}
    onStart={() => { transitioning.current = false }}
    onChange={() => onHeading(Math.atan2(camera.position.x, camera.position.z))} />
}
