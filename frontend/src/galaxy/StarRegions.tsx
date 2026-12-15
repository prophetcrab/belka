import { useMemo } from 'react'
import type { StarRegion } from '../types/map'
import MapShape, { REGION_HEIGHT } from './MapShape'
import RegionBorders from './RegionBorders'

export default function StarRegions({ regions, selectedRegionId, onRegionClick, volumeIds }: {
  regions: StarRegion[]
  volumeIds: ReadonlySet<string>
  selectedRegionId: string | null
  onRegionClick: (id: string) => void
}) {
  const outlines = useMemo(() => regions.filter(r => r.controlPoints.length >= 3)
    .map(r => ({ id: r.id, color: r.edgeColor, vertices: r.controlPoints })), [regions])
  return <>
    <RegionBorders outlines={outlines} height={REGION_HEIGHT} omit={volumeIds} />
    {regions.map((region, index) => region.controlPoints.length >= 3 && (
      <MapShape key={region.id} kind="region" vertices={region.controlPoints}
        color={region.color} edge={region.edgeColor} index={index}
        concealed={volumeIds.has(region.id)} selected={selectedRegionId === region.id}
        onSelect={volumeIds.has(region.id) ? undefined : () => onRegionClick(region.id)} />
    ))}
  </>
}
