import { useMemo, useState, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import type { SubRegion } from '../pages/regionEditor/types'
import { dotTex16 } from './utils'

const Y_PLANE = 0.38
const BOOT_DURATION = 1.0

// ── 基于名称的确定性彩色 ──
function hashColor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0
  const hue = ((h % 360) + 360) % 360
  return `hsl(${hue}, 75%, 68%)`
}

// ── 单个航道：开放折线 + 双层流动虚线（含启动动画） ──
function RouteMesh({ name, vertices, booting, wakeTime, isEarlyBird, visible }: {
  name: string
  vertices: [number, number][]
  booting: boolean
  wakeTime: number
  isEarlyBird: boolean
  visible: boolean
}) {
  const color = useMemo(() => hashColor(name), [name])
  const tex = useMemo(() => dotTex16(), [])
  const coreRef = useRef<any>(null)
  const glowRef = useRef<any>(null)

  const [bootOpacity, setBootOpacity] = useState(0)
  const startRef = useRef(0)
  const wasBooting = useRef(false)

  useEffect(() => {
    if (booting && !wasBooting.current) {
      setBootOpacity(0)
      startRef.current = performance.now()
    } else if (!booting && !visible) {
      setBootOpacity(0)
    } else if (!booting && wasBooting.current) {
      setBootOpacity(1)
    }
    wasBooting.current = booting
  }, [booting, visible])

  useFrame(() => {
    if (!booting || bootOpacity >= 1) return
    const elapsed = (performance.now() - startRef.current) / 1000
    const p = Math.min(elapsed / BOOT_DURATION, 1)

    let op: number
    if (isEarlyBird) {
      const flickerStart = wakeTime - 0.03
      const flickerEnd = wakeTime + 0.12
      if (p < flickerStart) {
        op = 0
      } else if (p < flickerEnd) {
        const phase = (p - flickerStart) * 80
        op = Math.abs(Math.sin(phase)) > 0.4 ? 1 : 0.15
      } else {
        const settle = (p - flickerEnd) / 0.25
        op = Math.min(settle, 1)
      }
    } else {
      if (p < wakeTime) {
        op = 0
      } else {
        const fade = (p - wakeTime) / 0.2
        op = Math.min(fade, 1)
      }
    }
    setBootOpacity(op)
  })

  // 流动虚线：亮芯层快、辉光层慢，叠出闪烁感；透明度乘启动进度
  useFrame((_, delta) => {
    if (coreRef.current?.material) {
      coreRef.current.material.dashOffset -= delta * 0.35
      coreRef.current.material.opacity = 0.95 * bootOpacity
    }
    if (glowRef.current?.material) {
      glowRef.current.material.dashOffset -= delta * 0.2
      glowRef.current.material.opacity = 0.22 * bootOpacity
    }
  })

  const points = vertices.map(([x, z]) => [x, Y_PLANE + 0.02, z] as [number, number, number])

  return (
    <group>
      <Line ref={glowRef} points={points} color={color} lineWidth={5}
        dashed dashSize={0.26} gapSize={0.16} transparent opacity={0} depthTest />
      <Line ref={coreRef} points={points} color={color} lineWidth={1.8}
        dashed dashSize={0.18} gapSize={0.12} transparent opacity={0} depthTest />
      {vertices.map(([x, z], j) => (
        <sprite key={j} position={[x, Y_PLANE + 0.008, z]} scale={[0.05, 0.05, 1]}>
          <spriteMaterial map={tex} color={color} transparent opacity={0.7 * bootOpacity} depthTest={true} depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}

// ── 主组件 ──
export default function RouteOverlay({ visible, filterRegions }: { visible: boolean; filterRegions: string[] }) {
  const [rawData, setRawData] = useState<Record<string, SubRegion[]> | null>(null)
  const [booting, setBooting] = useState(false)
  const prevVisible = useRef(false)

  useEffect(() => {
    fetch('/api/routes').then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setRawData(j.data)
      else setRawData({})
    }).catch(e => { console.error('Route API:', e); setRawData({}) })
  }, [])

  useEffect(() => {
    if (visible && !prevVisible.current) {
      setBooting(true)
      const timer = setTimeout(() => setBooting(false), BOOT_DURATION * 1000 + 200)
      return () => clearTimeout(timer)
    }
    if (!visible) setBooting(false)
    prevVisible.current = visible
  }, [visible])

  const shapes = useMemo(() => {
    const result: { id: string; name: string; vertices: [number, number][] }[] = []
    if (!rawData) return result
    for (const [regionId, list] of Object.entries(rawData)) {
      if (filterRegions.length > 0 && !filterRegions.includes(regionId)) continue
      for (const sr of list) {
        const isDrawn = sr.drawn ?? (sr.vertices && sr.vertices.length > 0)
        if (!isDrawn || sr.vertices.length < 2) continue
        result.push({ id: `${regionId}_${sr.name}`, name: sr.name, vertices: sr.vertices })
      }
    }
    return result
  }, [rawData, filterRegions])

  const bootParams = useMemo(() => {
    const indices = shapes.map((_, i) => i)
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]]
    }
    const earlyBirds = new Set(indices.slice(0, Math.min(3, indices.length)))
    return shapes.map((_, i) => ({
      wakeTime: earlyBirds.has(i)
        ? 0.05 + Array.from(earlyBirds).indexOf(i) * 0.08
        : 0.3 + Math.random() * 0.3,
      isEarlyBird: earlyBirds.has(i),
    }))
  }, [shapes])

  if (!visible && !booting) return null

  return (
    <>
      {shapes.map((item, i) => {
        const bp = bootParams[i]
        return (
          <RouteMesh
            key={item.id}
            name={item.name}
            vertices={item.vertices}
            booting={booting}
            wakeTime={bp.wakeTime}
            isEarlyBird={bp.isEarlyBird}
            visible={visible}
          />
        )
      })}
    </>
  )
}
