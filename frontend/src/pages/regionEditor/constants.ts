import { regionPalette } from '../../styles/regionPalette'
import { STAR_REGIONS } from '../../data/starRegions'

export const REGION_COLORS = Object.fromEntries(STAR_REGIONS.map(r => [r.id, { fill: regionPalette[r.id].color, edge: regionPalette[r.id].edgeColor }]))

export const SUBREGION_COLORS = {
  district: { fill: '#eab308', edge: '#fbbf24' },
  route:    { fill: '#22d3ee', edge: '#67e8f9' },
} as const

export const Y_EDIT = 0.35
export const EDITOR_FOV = 35

/** 图层开关 */
export const LAYERS = [
  { key: 'nation',   label: '国家' },
  { key: 'region',   label: '星区' },
  { key: 'district', label: '航区' },
  { key: 'route',    label: '航道' },
  { key: 'world',    label: '世界' },
] as const

export const DRAW_TOOLS = LAYERS.filter(layer => layer.key !== 'world')

export type LayerKey = typeof LAYERS[number]['key']
export type Tool = typeof DRAW_TOOLS[number]['key']
