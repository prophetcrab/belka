import { useMemo, useState, useEffect } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'

const Y_PLANE = 0.35
interface SubRegion {
  name: string
  kind: 'district' | 'route'
  drawn: boolean
  vertices: [number, number][]
}

function hashColor(name: string): { fill: string; edge: string } {
  let h = 0
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0
  const hue = ((h % 360) + 360) % 360
  return {
    fill: `hsl(${hue}, 60%, 55%)`,
    edge: `hsl(${hue}, 75%, 70%)`,
  }
}

function signedArea(pts: [number, number][]): number {
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i]
    const [x2, z2] = pts[(i + 1) % pts.length]
    area += (x2 - x1) * (z2 + z1)
  }
  return area
}

let _dotTex: THREE.Texture | null = null
function dotTexture(): THREE.Texture {
  if (_dotTex) return _dotTex
  const c = document.createElement('canvas')
  c.width = 16; c.height = 16
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.1, 'rgba(255,255,255,0.8)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.2)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 16, 16)
  _dotTex = new THREE.CanvasTexture(c)
  return _dotTex
}

export default function DistrictOverlay({ visible, filterRegions }: { visible: boolean; filterRegions: string[] }) {
  const [rawData, setRawData] = useState<Record<string, SubRegion[]> | null>(null)

  useEffect(() => {
    fetch('/api/districts').then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setRawData(j.data)
      else setRawData({})
    }).catch(e => { console.error('District API:', e); setRawData({}) })
  }, [])

  const shapes = useMemo(() => {
    const result: { id: string; name: string; color: { fill: string; edge: string }; vertices: [number, number][]; fillGeo: THREE.ShapeGeometry }[] = []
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
        result.push({ id: `${regionId}_${sr.name}`, name: sr.name, color: hashColor(`${regionId}_${sr.name}`), vertices: pts, fillGeo })
      }
    }
    return result
  }, [rawData, filterRegions])

  const tex = useMemo(() => dotTexture(), [])

  if (!visible) return null

  return (
    <>
      {shapes.map(item => (
        <group key={item.id}>
          <mesh geometry={item.fillGeo}>
            <meshBasicMaterial color={item.color.fill} transparent opacity={0.15} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <Line
            points={[...item.vertices, item.vertices[0]].map(([x, z]) => [x, Y_PLANE + 0.02, z] as [number, number, number])}
            color={item.color.edge}
            lineWidth={2}
            transparent
            opacity={0.8}
            depthTest
          />
          {item.vertices.map(([x, z], j) => (
            <sprite key={j} position={[x, Y_PLANE + 0.008, z]} scale={[0.07, 0.07, 1]}>
              <spriteMaterial map={tex} color={item.color.edge} transparent opacity={0.7} depthTest={true} depthWrite={false} />
            </sprite>
          ))}
        </group>
      ))}
    </>
  )
}
