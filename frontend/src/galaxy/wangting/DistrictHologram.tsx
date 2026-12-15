import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, MathUtils, Vector3, Vector4, type BufferGeometry, type Group } from 'three'
import { useDistrictHover } from './useDistrictHover'
import DistrictBoundary from './DistrictBoundary'
import type { ReadoutRef } from './DistrictReadout'
import { shellVertex, shellFragment } from './shellShaders'

interface Props {
  geometry: BufferGeometry
  tint?: string
  name: string
  readout: ReadoutRef
  interactive: boolean
  visible: boolean
  onSelect?: () => void
}

export default function DistrictHologram({ geometry, tint, name, readout, interactive, visible, onSelect }: Props) {
  const group = useRef<Group>(null)
  const hover = useDistrictHover(geometry, visible && interactive, readout, name, true)
  // 退出动画结束后才释放 GPU 缓冲。快速切换时沿当前进度反向播放。
  const [retained, setRetained] = useState(visible)
  useEffect(() => { if (visible) setRetained(true) }, [visible])
  const mounted = visible || retained
  useEffect(() => {
    if (mounted) return () => geometry.dispose()
  }, [geometry, mounted])
  const uniforms = useMemo(() => {
    const color = new Color(tint)
    const bounds = geometry.boundingBox
    const center = bounds?.getCenter(new Vector3()) ?? new Vector3()
    const radius = bounds ? bounds.getSize(new Vector3()).length() / 2 : 1
    return {
      uOrigin: { value: new Vector4(center.x, center.y, center.z, radius) },
      uTint: { value: new Vector4(color.r, color.g, color.b, tint ? 1 : 0) },
      uView: { value: new Vector3(0, 0, 1) },
      ...hover.uniforms,
    }
  }, [geometry, tint, hover.uniforms])

  useFrame(({ gl }, dt) => {
    if (!group.current) return
    const view = uniforms.uView.value
    const still = hover.motion.matches
    const delta = Math.min(dt, .1)
    view.x = still ? Number(visible) : MathUtils.clamp(view.x + delta * (visible ? 1.18 : -2.8), 0, 1)
    if (!visible && view.x === 0) {
      setRetained(false)
      return
    }
    const rise = MathUtils.smoothstep(view.x, 0, .94)
    group.current.scale.y = .05 + .95 * rise
    group.current.position.y = .15 * (1 - rise)
    view.y = still ? -1 : (Math.max(0, view.y) + delta * .54) % (Math.PI * 2)
    view.z = Math.max(1, gl.getPixelRatio())
  })

  if (!mounted) return null
  return (
    <group ref={group} renderOrder={2}>
      {/* 深度预写只保留离镜头最近的一层，凹面透叠时也不会加倍发亮。 */}
      <mesh geometry={geometry}>
        <meshBasicMaterial transparent colorWrite={false} depthWrite polygonOffset polygonOffsetUnits={1} />
      </mesh>
      <mesh geometry={geometry} renderOrder={1}
        {...hover.handlers}
        onClick={visible && onSelect ? event => {
          event.stopPropagation()
          if (event.delta < 5) onSelect()
        } : undefined}>
        <shaderMaterial transparent premultipliedAlpha depthWrite={false}
          uniforms={uniforms} vertexShader={shellVertex} fragmentShader={shellFragment} />
      </mesh>
      {visible && interactive && <DistrictBoundary geometry={geometry} hover={hover.current} />}
    </group>
  )
}
