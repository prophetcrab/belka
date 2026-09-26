import { useState, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { haloTex32, STAR_OFFSETS } from './utils'

// 高于航道线（0.38 + 0.02 = 0.40），避免共面导致的 z-fighting 闪烁
const Y_PLANE = 0.42

interface Planet { name: string; type: string; satellites: { name: string }[] }
interface WorldStar { name: string; type: string; color: string }
interface World {
  name: string; position: [number, number] | null
  stars: WorldStar[]; planets: Planet[]
}

export default function WorldLayer({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<{ world: World; id: string }[]>([])

  const loadData = () => {
    fetch('/api/worlds').then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        const result: { world: World; id: string }[] = []
        for (const w of j.data) {
          if (w.position) {
            result.push({ world: w, id: `${w.region_id}_${w.owner_name || w.district_name}_${w.name}` })
          }
        }
        setItems(result)
      }
    }).catch(e => console.error('WorldLayer API:', e))
  }

  useEffect(() => { loadData() }, [])
  useEffect(() => { if (visible) loadData() }, [visible])

  const tex = useMemo(() => haloTex32(), [])

  if (!visible) return null

  return (
    <>
      {items.map(({ world, id }) => {
        if (!world.position) return null
        const [wx, wz] = world.position
        const stars = world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
        const offs = STAR_OFFSETS[Math.min(stars.length, 4) - 1] || STAR_OFFSETS[0]
        return stars.slice(0, 4).map((s, si) => (
          <sprite key={`${id}_s${si}`} position={[wx + offs[si][0], Y_PLANE + si * 0.005, wz + offs[si][1]]} scale={[0.025, 0.025, 1]}>
            <spriteMaterial map={tex} color={s.color || '#ffcc44'} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ))
      })}
    </>
  )
}
