import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { signedArea } from './utils'
import { STAR_REGIONS, type StarRegion } from '../data/starRegions'
import type { ThreeEvent } from '@react-three/fiber'

const Y_PLANE = 0.15
const TUBE_RADIUS = 0.005
const GLOW_RADIUS = 0.025
const CURVE_SAMPLES = 200
const HOVER_Y_OFFSET = 0.03
const BOOT_DURATION = 1.0    // 启动动画总时长（秒）

// ═══════════════════════════════════════════════
// 配色 —— 填充/描边取各星区自己的势力色（region.color / edgeColor）
// ═══════════════════════════════════════════════
const FILL_OPACITY = 0.07
const FILL_OPACITY_HOVER = 0.16
const EDGE_OPACITY = 0.9
const GLOW_OPACITY = 0.16
const GLOW_OPACITY_HOVER = 0.35

let _dotTex: THREE.Texture | null = null
function dotTexture(): THREE.Texture {
  if (_dotTex) return _dotTex
  const c = document.createElement('canvas')
  c.width = 32; c.height = 32
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.06, 'rgba(200,245,255,0.9)')
  g.addColorStop(0.2, 'rgba(6,182,212,0.5)')
  g.addColorStop(0.45, 'rgba(6,182,212,0.1)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 32, 32)
  _dotTex = new THREE.CanvasTexture(c)
  return _dotTex
}

interface RegionGeo {
  fillGeo: THREE.ShapeGeometry
  tubeGeo: THREE.TubeGeometry
  glowGeo: THREE.TubeGeometry
  markers: THREE.Vector3[]
}

function buildRegionGeometry(region: StarRegion): RegionGeo {
  let cpts = region.controlPoints as [number, number][]
  if (signedArea(cpts) < 0) cpts = [...cpts].reverse()

  const pts3 = cpts.map(([x, z]) => new THREE.Vector3(x, Y_PLANE, z))

  const shape = new THREE.Shape()
  shape.moveTo(cpts[0][0], cpts[0][1])
  for (let i = 1; i < cpts.length; i++) {
    shape.lineTo(cpts[i][0], cpts[i][1])
  }
  shape.closePath()
  const fillGeo = new THREE.ShapeGeometry(shape)
  fillGeo.rotateX(Math.PI / 2)
  fillGeo.translate(0, Y_PLANE, 0)

  const curve = new THREE.CatmullRomCurve3([...pts3, pts3[0]], true, 'catmullrom', 0)
  const tubeGeo = new THREE.TubeGeometry(curve, CURVE_SAMPLES, TUBE_RADIUS, 8, true)
  const glowGeo = new THREE.TubeGeometry(curve, CURVE_SAMPLES, GLOW_RADIUS, 10, true)

  return { fillGeo, tubeGeo, glowGeo, markers: pts3 }
}

// ═══════════════════════════════════════════════
// 单星区渲染（内含启动动画逻辑）
// ═══════════════════════════════════════════════
function RegionMesh({
  region, hovered, selected, onHover, onLeave, onClick, booting, wakeTime, isEarlyBird, visible,
}: {
  region: StarRegion
  hovered: boolean
  selected: boolean
  onHover: (e: ThreeEvent<PointerEvent>) => void
  onLeave: (e: ThreeEvent<PointerEvent>) => void
  onClick?: (e: ThreeEvent<MouseEvent>) => void
  booting: boolean
  wakeTime: number
  isEarlyBird: boolean
  visible: boolean
}) {
  const geo = useMemo(() => buildRegionGeometry(region), [region])
  // 顶点更新后释放旧几何体，避免 GPU 泄漏
  useEffect(() => () => {
    geo.fillGeo.dispose()
    geo.tubeGeo.dispose()
    geo.glowGeo.dispose()
  }, [geo])
  const tex = useMemo(() => dotTexture(), [])
  const groupRef = useRef<THREE.Group>(null)

  // ── 选中/悬停动画进度（lerp）──
  const animRef = useRef(0)
  const fillMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const edgeMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const regionFill = useMemo(() => new THREE.Color(region.color || '#06b6d4'), [region])
  const regionEdge = useMemo(() => new THREE.Color(region.edgeColor || '#67e8f9'), [region])
  const white = useMemo(() => new THREE.Color('#ffffff'), [])
  const markerMatRef = useRef<THREE.SpriteMaterial>(null)

  // ── 启动动画进度（必须声明在下面读取它的 useFrame 之前）──
  const [bootOpacity, setBootOpacity] = useState(0)
  const startRef = useRef(0)
  const wasBooting = useRef(false)

  useFrame(() => {
    const target = selected ? 1 : hovered ? 0.35 : 0
    animRef.current += (target - animRef.current) * 0.06
    const t = animRef.current
    const bo = bootOpacity

    if (fillMatRef.current) {
      fillMatRef.current.opacity = THREE.MathUtils.lerp(FILL_OPACITY, FILL_OPACITY_HOVER, t) * bo
      fillMatRef.current.color.copy(regionFill).lerp(white, t * 0.5)
    }
    if (glowMatRef.current) {
      glowMatRef.current.opacity = THREE.MathUtils.lerp(GLOW_OPACITY, GLOW_OPACITY_HOVER, t) * bo
      glowMatRef.current.color.copy(regionFill).lerp(white, t * 0.4)
    }
    if (edgeMatRef.current) {
      edgeMatRef.current.opacity = THREE.MathUtils.lerp(EDGE_OPACITY, 1, t) * bo
      edgeMatRef.current.color.copy(regionEdge).lerp(white, t * 0.5)
    }
    if (markerMatRef.current) {
      markerMatRef.current.opacity = THREE.MathUtils.lerp(0.75, 1, t) * bo
      markerMatRef.current.color.copy(regionEdge).lerp(white, t)
    }
    // 悬停/选中升高
    if (groupRef.current) {
      const targetY = Y_PLANE + HOVER_Y_OFFSET * t * 1.2
      groupRef.current.position.y += (targetY - groupRef.current.position.y) * 0.1
    }
  })

  // ── 启动动画进度 ──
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

  // ── 悬停升高（已在主 useFrame 中处理）──

  return (
    <group ref={groupRef}>
      <mesh geometry={geo.glowGeo} renderOrder={8}>
        <meshBasicMaterial ref={glowMatRef} color={region.color || '#06b6d4'} transparent opacity={GLOW_OPACITY} depthTest={true} depthWrite={false} />
      </mesh>
      <mesh geometry={geo.fillGeo} renderOrder={8} onPointerOver={onHover} onPointerOut={onLeave} onClick={onClick}>
        <meshBasicMaterial ref={fillMatRef} color={region.color || '#06b6d4'} transparent opacity={FILL_OPACITY} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.tubeGeo} renderOrder={8}>
        <meshBasicMaterial ref={edgeMatRef} color={region.edgeColor || '#67e8f9'} transparent opacity={EDGE_OPACITY} depthTest={true} depthWrite={false} />
      </mesh>
      {geo.markers.map((p, i) => (
        <sprite key={i} position={[p.x, Y_PLANE + 0.008, p.z]} scale={[0.1, 0.1, 1]} renderOrder={8}>
          <spriteMaterial ref={i === 0 ? markerMatRef : undefined} map={tex} color={region.edgeColor || '#67e8f9'} transparent opacity={0.75} depthTest={true} depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}

// ═══════════════════════════════════════════════
// 主组件
// ═══════════════════════════════════════════════
export default function StarRegions({ visible, selectedRegionId, onRegionClick, children }: {
  visible: boolean
  selectedRegionId?: string | null
  onRegionClick?: (id: string) => void
  children?: React.ReactNode
}) {
  const ref = useRef<THREE.Group>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  // 星区几何以数据库为准：静态表作为初始值与兜底，挂载后用 API 顶点覆盖
  const [regions, setRegions] = useState<StarRegion[]>(STAR_REGIONS)
  // 追踪开机状态
  const [booting, setBooting] = useState(visible)
  const prevVisible = useRef(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/regions').then(r => r.json()).then(j => {
      if (cancelled || j.code !== 200 || !Array.isArray(j.data)) return
      setRegions(prev => {
        const byId = new Map(prev.map(r => [r.id, r]))
        for (const d of j.data) {
          const verts = (d.vertices || []) as [number, number][]
          const base = byId.get(d.region_id)
          if (base) {
            // 已知星区：仅当数据库顶点可构成多边形时覆盖
            if (verts.length >= 3) byId.set(d.region_id, { ...base, controlPoints: verts })
          } else if (verts.length >= 3) {
            // 编辑器新建、静态表里没有的星区
            byId.set(d.region_id, {
              id: d.region_id,
              name: d.name,
              subtitle: d.subtitle || '',
              description: d.description || '',
              controlPoints: verts,
              color: d.color || '#06b6d4',
              edgeColor: d.color || '#22d3ee',
              opacity: 0.16,
            })
          }
        }
        return Array.from(byId.values())
      })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (visible && !prevVisible.current) {
      setBooting(true)
      const timer = setTimeout(() => setBooting(false), BOOT_DURATION * 1000 + 200)
      return () => clearTimeout(timer)
    }
    if (!visible) {
      setBooting(false)
    }
    prevVisible.current = visible
  }, [visible])

  // 每个星区的唤醒参数（按 id 集合缓存，顶点更新不触发重算）
  const regionIdsKey = regions.map(r => r.id).join(',')
  const bootParams = useMemo(() => {
    const indices = regions.map((_, i) => i)
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]]
    }
    const earlyBirds = new Set(indices.slice(0, 3))

    return regions.map((_, i) => ({
      wakeTime: earlyBirds.has(i)
        ? 0.05 + Array.from(earlyBirds).indexOf(i) * 0.08
        : 0.3 + Math.random() * 0.3,
      isEarlyBird: earlyBirds.has(i),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionIdsKey])

  useFrame(() => {
    if (ref.current) ref.current.rotation.y += 0.00035
  })

  const makeHandlers = useCallback((id: string) => ({
    onHover: () => setHoveredId(id),
    onLeave: () => setHoveredId(null),
    onClick: () => onRegionClick?.(id),
  }), [onRegionClick])

  return (
    <group ref={ref}>
      {regions.map((region, i) => {
        const bp = bootParams[i]
        const h = makeHandlers(region.id)
        return (
          <RegionMesh
            key={region.id}
            region={region}
            hovered={hoveredId === region.id}
            selected={selectedRegionId === region.id}
            onHover={h.onHover}
            onLeave={h.onLeave}
            onClick={h.onClick}
            booting={booting}
            wakeTime={bp.wakeTime}
            isEarlyBird={bp.isEarlyBird}
            visible={visible}
          />
        )
      })}
      {children}
    </group>
  )
}
