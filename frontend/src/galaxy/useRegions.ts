import { useMemo } from 'react'
import { listRegions } from '../api/map'
import { useResource } from '../hooks/useResource'
import type { StarRegion } from '../types/map'
import { regionPalette } from '../styles/regionPalette'
import { STAR_REGIONS } from '../data/starRegions'

const defaults: (StarRegion & { nationId: string })[] = STAR_REGIONS.map(r => ({
  ...r, ...regionPalette[r.id],
}))

/** 列表接口已包含几何和详情。菜单、星盘和详情面板共享同一份快照。 */
export function useRegions() {
  const { data } = useResource(listRegions)
  return useMemo(() => {
    if (!Array.isArray(data)) return defaults
    return data.map(d => {
      const base = defaults.find(r => r.id === d.region_id)
      return {
        id: d.region_id, nationId: d.nation_id, name: d.name, subtitle: d.subtitle || '',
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
