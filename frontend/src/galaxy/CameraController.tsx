import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getOrbitControls } from './orbitControls'

/** 相机过渡：俯视/默认视角之间插值，并同步 OrbitControls 的自转速度 */
function CameraController({ topDown }: { topDown: boolean }) {
  const camera = useThree((s) => s.camera)
  const topTarget = useMemo(() => new THREE.Vector3(0, 20, 0.5), [])
  const defaultTarget = useMemo(() => new THREE.Vector3(0, 8, 13), [])
  const prevTopDown = useRef(topDown)
  const transitioning = useRef(false)

  // 检测 topDown 变化，启动过渡
  if (prevTopDown.current !== topDown) {
    prevTopDown.current = topDown
    transitioning.current = true
  }

  useFrame(() => {
    const orbitControls = getOrbitControls()
    if (!orbitControls || !transitioning.current) return

    const target = topDown ? topTarget : defaultTarget
    const targetSpeed = topDown ? 0.02 : 0.08

    camera.position.lerp(target, 0.04)
    orbitControls.autoRotateSpeed = THREE.MathUtils.lerp(
      orbitControls.autoRotateSpeed, targetSpeed, 0.04,
    )
    if (camera.position.distanceTo(target) < 0.1) {
      camera.position.copy(target)
      orbitControls.autoRotateSpeed = targetSpeed
      transitioning.current = false
    }
  })

  return null
}

export default CameraController
