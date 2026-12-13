import { useMemo } from 'react'
import { useLayerData } from './mapLayers'
import { STAR_REGIONS, type StarRegion } from '../data/starRegions'
import MapShape from './MapShape'

interface RegionRecord extends Omit<StarRegion, 'id' | 'edgeColor' | 'controlPoints' | 'opacity'> {
  region_id: string
  vertices: number[][]
}

/** 列表接口已包含几何和详情。菜单、星盘和详情面板共享同一份快照。 */
export function useRegions() {
  const data = useLayerData<RegionRecord[]>('regions')
  return useMemo(() => {
    if (!Array.isArray(data)) return STAR_REGIONS
    return data.map(d => {
      const base = STAR_REGIONS.find(r => r.id === d.region_id)
      return {
        id: d.region_id, name: d.name, subtitle: d.subtitle || '',
        description: d.description || base?.description || '',
        stats: d.stats ?? base?.stats ?? [], sections: d.sections ?? base?.sections ?? [],
        controlPoints: d.vertices ?? [],
        // 保留原有星图配色，新星区使用编辑器颜色。
        color: base?.color || d.color || '#06b6d4',
        edgeColor: base?.edgeColor || d.color || '#22d3ee',
        opacity: base?.opacity ?? 0.16,
      }
    })
  }, [data])
}

export default function StarRegions({ regions, selectedRegionId, onRegionClick }: {
  regions: StarRegion[]
  selectedRegionId: string | null
  onRegionClick: (id: string) => void
}) {
  return regions.map((region, index) => region.controlPoints.length >= 3 && (
    <MapShape key={region.id} kind="region" vertices={region.controlPoints}
      color={region.color} edge={region.edgeColor} index={index}
      selected={selectedRegionId === region.id} onSelect={() => onRegionClick(region.id)} />
  ))
}
