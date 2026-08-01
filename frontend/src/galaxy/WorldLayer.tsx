import { useState, useEffect, useMemo } from 'react'
import * as THREE from 'three'

const Y_PLANE = 0.4

interface Planet { name: string; type: string; satellites: { name: string }[] }
interface WorldStar { name: string; type: string; color: string }
interface World {
  name: string; position: [number, number]
  stars: WorldStar[]; planets: Planet[]
}

let _tex: THREE.Texture | null = null
function haloTexture(): THREE.Texture {
  if (_tex) return _tex
  const c = document.createElement('canvas'); c.width = 32; c.height = 32
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.05, 'rgba(255,255,255,1)')
  g.addColorStop(0.12, 'rgba(255,255,255,0.7)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.2)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.03)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32)
  _tex = new THREE.CanvasTexture(c)
  return _tex
}

export default function WorldLayer({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<{ world: World; id: string }[]>([])

  const loadData = () => {
    fetch('/api/worlds').then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        const result: { world: World; id: string }[] = []
        for (const w of j.data) {
          if (w.position && (w.position[0] !== 0 || w.position[1] !== 0)) {
            result.push({ world: w, id: `${w.region_id}_${w.district_name}_${w.name}` })
          }
        }
        setItems(result)
      }
    }).catch(e => console.error('WorldLayer API:', e))
  }

  useEffect(() => { loadData() }, [])
  useEffect(() => { if (visible) loadData() }, [visible])

  const tex = useMemo(() => haloTexture(), [])

  if (!visible) return null

  const offsets: [number, number][][] = [[[0, 0]], [[-0.06, 0], [0.06, 0]], [[0, 0], [-0.08, -0.04], [0.08, -0.04]], [[-0.06, -0.04], [0.06, -0.04], [-0.06, 0.04], [0.06, 0.04]]]

  return (
    <>
      {items.map(({ world, id }) => {
        const stars = world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
        const offs = offsets[Math.min(stars.length, 4) - 1] || offsets[0]
        return stars.slice(0, 4).map((s, si) => (
          <sprite key={`${id}_s${si}`} position={[world.position[0] + offs[si][0], Y_PLANE + si * 0.005, world.position[1] + offs[si][1]]} scale={[0.025, 0.025, 1]}>
            <spriteMaterial map={tex} color={s.color || '#ffcc44'} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ))
      })}
    </>
  )
}
