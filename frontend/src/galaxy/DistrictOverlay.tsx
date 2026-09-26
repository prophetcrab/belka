import { useMemo, useState, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import type { SubRegion } from '../pages/regionEditor/types'
import { signedArea, dotTex16 } from './utils'

const Y_PLANE = 0.35
const BOOT_DURATION = 1.0

// ── 基于名称的确定性彩色 ──
function hashColor(name: string): { fill: string; edge: string } {
  let h = 0
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0
  const hue = ((h % 360) + 360) % 360
  return {
    fill: `hsl(${hue}, 60%, 55%)`,
    edge: `hsl(${hue}, 75%, 70%)`,
  }
}

// ── 单个航区 Mesh（含启动动画） ──
function DistrictMesh({ name, vertices, fillGeo, booting, wakeTime, isEarlyBird, visible }: {
  name: string
  vertices: [number, number][]
  fillGeo: THREE.ShapeGeometry
  booting: boolean
  wakeTime: number
  isEarlyBird: boolean
  visible: boolean
}) {
  const colors = useMemo(() => hashColor(name), [name])
  const tex = useMemo(() => dotTex16(), [])
  const fillRef = useRef<THREE.MeshBasicMaterial>(null)

  // 启动动画进度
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

  // 将 bootOpacity 应用到材质
  useFrame(() => {
    if (fillRef.current) fillRef.current.opacity = 0.15 * bootOpacity
  })

  return (
    <group>
      <mesh geometry={fillGeo}>
        <meshBasicMaterial ref={fillRef} color={colors.fill} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Line
        points={[...vertices, vertices[0]].map(([x, z]) => [x, Y_PLANE + 0.02, z] as [number, number, number])}
        color={colors.edge}
        lineWidth={2}
        transparent
        opacity={0.8 * bootOpacity}
        depthTest
      />
      {vertices.map(([x, z], j) => (
        <sprite key={j} position={[x, Y_PLANE + 0.008, z]} scale={[0.07, 0.07, 1]}>
          <spriteMaterial map={tex} color={colors.edge} transparent opacity={0.7 * bootOpacity} depthTest={true} depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}

// ── 主组件 ──
export default function DistrictOverlay({ visible, filterRegions }: { visible: boolean; filterRegions: string[] }) {
  const [rawData, setRawData] = useState<Record<string, SubRegion[]> | null>(null)
  const [booting, setBooting] = useState(false)
  const prevVisible = useRef(false)

  useEffect(() => {
    fetch('/api/districts').then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setRawData(j.data)
      else setRawData({})
    }).catch(e => { console.error('District API:', e); setRawData({}) })
  }, [])

  // 启动动画触发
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
    const result: { id: string; name: string; vertices: [number, number][]; fillGeo: THREE.ShapeGeometry }[] = []
    if (!rawData) return result
    for (const [regionId, list] of Object.entries(rawData)) {
      if (filterRegions.length > 0 && !filterRegions.includes(regionId)) continue
      for (const sr of list) {
        const isDrawn = sr.drawn ?? (sr.vertices && sr.vertices.length > 0)
        if (!isDrawn || sr.vertices.length < 3) continue
        let pts = [...sr.vertices]
        if (signedArea(pts) < 0) pts = pts.reverse()
        const shape = new THREE.Shape()
        shape.moveTo(pts[0][0], pts[0][1])
        for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1])
        shape.closePath()
        const fillGeo = new THREE.ShapeGeometry(shape)
        fillGeo.rotateX(Math.PI / 2)
        fillGeo.translate(0, Y_PLANE, 0)
        result.push({ id: `${regionId}_${sr.name}`, name: sr.name, vertices: pts, fillGeo })
      }
    }
    return result
  }, [rawData, filterRegions])

  // shapes 重建时释放上一批几何体，避免 GPU 显存泄漏
  useEffect(() => {
    const geos = shapes.map(s => s.fillGeo)
    return () => { for (const g of geos) g.dispose() }
  }, [shapes])

  // 启动参数（稳定随机 shuffle，与 StarRegions 同理）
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
          <DistrictMesh
            key={item.id}
            name={item.name}
            vertices={item.vertices}
            fillGeo={item.fillGeo}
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
