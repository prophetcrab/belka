import type { SubRegion } from './types'

/** 王庭星区默认航区：首次加载且库里没有航区时补上 */
export const DEFAULT_DISTRICTS: Record<string, SubRegion[]> = {
  wangting: [
    { name: '王庭航区', drawn: false, vertices: [] },
    { name: '芬里尔航区', drawn: false, vertices: [] },
    { name: '安维拉-格罗顿航区', drawn: false, vertices: [] },
    { name: '阿罗哈尔航区', drawn: false, vertices: [] },
  ],
}

/** 画笔工具（与 LAYERS 的颜色一致） */
export const DRAW_TOOLS = [
  { key: 'nation',   label: '国家', color: '#818cf8' },
  { key: 'region',   label: '星区', color: '#f87171' },
  { key: 'district', label: '航区', color: '#fbbf24' },
  { key: 'route',    label: '航道', color: '#67e8f9' },
] as const

/** 图层开关 */
export const LAYERS = [
  { key: 'nation',   label: '国家', color: '#818cf8', icon: '◈' },
  { key: 'region',   label: '星区', color: '#f87171', icon: '⬡' },
  { key: 'district', label: '航区', color: '#fbbf24', icon: '▣' },
  { key: 'route',    label: '航道', color: '#67e8f9', icon: '▤' },
  { key: 'world',    label: '世界', color: '#ffcc44', icon: '✦' },
] as const

export type LayerKey = typeof LAYERS[number]['key']

/** 编辑器面板共用配色 */
export const B = 'rgba(60,160,255,0.12)'
export const BH = 'rgba(60,160,255,0.3)'
export const glow = '0 0 8px rgba(60,160,255,0.06)'
