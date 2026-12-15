import { regionPalette } from '../../styles/regionPalette'
import { STAR_REGIONS } from '../../data/starRegions'

export const REGION_NAMES: Record<string, string> = Object.fromEntries(STAR_REGIONS.map(r => [r.id, r.name]))
export const REGION_COLORS = Object.fromEntries(STAR_REGIONS.map(r => [r.id, { fill: regionPalette[r.id].color, edge: regionPalette[r.id].edgeColor }]))

export const SUBREGION_COLORS = {
  district: { fill: '#eab308', edge: '#fbbf24' },
  route:    { fill: '#22d3ee', edge: '#67e8f9' },
} as const

export const Y_EDIT = 0.35

/** 图层开关 */
export const LAYERS = [
  { key: 'nation',   label: '国家', icon: '◈' },
  { key: 'region',   label: '星区', icon: '⬡' },
  { key: 'district', label: '航区', icon: '▣' },
  { key: 'route',    label: '航道', icon: '▤' },
  { key: 'world',    label: '世界', icon: '✦' },
] as const

export const DRAW_TOOLS = LAYERS.filter(layer => layer.key !== 'world')

export type LayerKey = typeof LAYERS[number]['key']
