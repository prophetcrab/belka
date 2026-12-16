/** 侧边栏子菜单数据（写死，方便随时修改和扩展） */
import type { ModuleConfig } from '../types'

export const M34_PATH = '/government/m34'

export const GOVERNMENT_ITEMS = [
  { id: 'gov_overview',  label: '帝国概览',   route: '', geometry: 'icosahedron', color: '#0891b2', accentColor: '#67e8f9' },
  { id: 'gov_divisions', label: '行政区划',   route: '', geometry: 'map',         color: '#0891b2', accentColor: '#67e8f9' },
  { id: 'gov_bulletins', label: '政令公报',   route: '', geometry: 'bulletin',    color: '#0891b2', accentColor: '#67e8f9' },
  { id: 'gov_structure', label: '政务院结构', route: '', geometry: 'hierarchy',   color: '#0891b2', accentColor: '#67e8f9' },
] as const satisfies ModuleConfig[]

export type GovernmentItem = typeof GOVERNMENT_ITEMS[number]

// ---- 骑士团列表 ----
export const KNIGHTS_ITEMS: ModuleConfig[] = [
  { id: 'k_yang',     label: '卡兰谷地的耀阳',   route: '/knights/yang',    geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'k_rong',     label: '荣光月桂',         route: '/knights/rong',    geometry: 'octahedron',  color: '#7c3aed', accentColor: '#a78bfa' },
  { id: 'k_take',     label: '塔克什多尔的猎犬', route: '/knights/take',    geometry: 'torusKnot',   color: '#ef4444', accentColor: '#f87171' },
  { id: 'k_busi',     label: '不死勇士',         route: '/knights/busi',    geometry: 'icosahedron', color: '#f97316', accentColor: '#fb923c' },
  { id: 'k_gray',     label: '灰烬使者',         route: '/knights/gray',    geometry: 'octahedron',  color: '#6b7280', accentColor: '#9ca3af' },
  { id: 'k_domin',    label: '多米尼牙之盾',     route: '/knights/domin',   geometry: 'torusKnot',   color: '#10b981', accentColor: '#34d399' },
  { id: 'k_ice',      label: '冰雪之傲',         route: '/knights/ice',     geometry: 'icosahedron', color: '#3b82f6', accentColor: '#60a5fa' },
  { id: 'k_pioneer',  label: '先驱者',           route: '/knights/pioneer', geometry: 'octahedron',  color: '#06b6d4', accentColor: '#22d3ee' },
  { id: 'k_blue',     label: '蓝色鸢尾花',       route: '/knights/blue',    geometry: 'torusKnot',   color: '#8b5cf6', accentColor: '#a78bfa' },
  { id: 'k_silent',   label: '寂静猎手',         route: '/knights/silent',  geometry: 'icosahedron', color: '#64748b', accentColor: '#94a3b8' },
  { id: 'k_scream',   label: '尖啸女妖',         route: '/knights/scream',  geometry: 'octahedron',  color: '#ec4899', accentColor: '#f472b6' },
]

// ---- 物种库子菜单 ----
export const SPECIES_ITEMS: ModuleConfig[] = [
  { id: 's_smart',   label: '智慧物种', route: '', geometry: 'icosahedron', color: '#22d3ee', accentColor: '#67e8f9' },
  { id: 's_wild',    label: '野生物种', route: '', geometry: 'octahedron',  color: '#84cc16', accentColor: '#a3e635' },
  { id: 's_hostile', label: '敌对物种', route: '', geometry: 'torusKnot',   color: '#ef4444', accentColor: '#f87171' },
]

/** 子菜单 key → 条目映射表。
 *  key 规则：顶级用模块 id（knights），下级用路径拼接 */
export const SUB_MENUS: Record<string, ModuleConfig[]> = {
  government: GOVERNMENT_ITEMS,
  knights: KNIGHTS_ITEMS,
  species: SPECIES_ITEMS,
}
