import { districtCount } from '../../data/districts.ts'
import { regionEnvelope } from '../../galaxy/wangting/partition.ts'
import type { StarRegion, SubRegion } from '../../types/map.ts'
import { measureSpace } from './districtSpace.ts'

// 采用行政区划的原始边界。星盘上为方便辨认而留出的间距不扣除体积。
export function empireTerritory(regions: StarRegion[], drawn?: Record<string, SubRegion[]>) {
  const points: number[][] = []
  let volume = 0
  const sectors = []
  for (const region of regions) {
    if (region.controlPoints.length < 3) continue
    const envelope = regionEnvelope(region.controlPoints)
    if (envelope.volume <= 0) continue
    points.push(...envelope.points)
    volume += envelope.volume
    const districts = districtCount(region.id) || (drawn?.[region.id] ?? []).filter(d => d.drawn && d.vertices.length >= 3).length
    sectors.push({ region, districts, ...measureSpace(envelope) })
  }
  const districts = sectors.reduce((sum, s) => sum + s.districts, 0)
  return { sectors, districts, ...measureSpace({ points, volume }) }
}

export type Territory = ReturnType<typeof empireTerritory>
