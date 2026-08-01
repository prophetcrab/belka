/** 侧边栏子菜单数据（写死，方便随时修改和扩展） */
import type { ModuleConfig } from '../types'

// ---- 势力子菜单 ----
export const FACTION_ITEMS: ModuleConfig[] = [
  { id: 'f_belka',  label: '贝尔卡王庭', route: '/factions/belka',  geometry: 'icosahedron', color: '#7c3aed', accentColor: '#a78bfa' },
  { id: 'f_ragul',  label: '拉古尔联合', route: '/factions/ragul',  geometry: 'octahedron',  color: '#3b82f6', accentColor: '#60a5fa' },
  { id: 'f_cloud',  label: '云霄天庭',   route: '/factions/cloud',  geometry: 'torusKnot',   color: '#e2e8f0', accentColor: '#f8fafc' },
]

// ---- 地理自然子菜单 ----
export const GEOGRAPHY_ITEMS: ModuleConfig[] = [
  { id: 'g_galaxy',  label: '星系总览', route: '/geography/galaxy',  geometry: 'torusKnot',   color: '#22c55e', accentColor: '#4ade80' },
  { id: 'g_regions', label: '星区',     route: '/geography/regions', geometry: 'icosahedron', color: '#a78bfa', accentColor: '#c4b5fd' },
]

// ---- 角色子菜单（按势力分） ----
export const CHARACTER_ITEMS: ModuleConfig[] = [
  { id: 'c_belka', label: '贝尔卡帝国', route: '', geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
]

// ---- 贝尔卡帝国下属 ----
export const BELKA_ITEMS: ModuleConfig[] = [
  { id: 'b_knights', label: '骑士团',           route: '',                           geometry: 'octahedron',  color: '#7c3aed', accentColor: '#a78bfa' },
  { id: 'b_magic',   label: '魔导技术研究院',   route: '/characters/belka/magic',    geometry: 'icosahedron', color: '#06b6d4', accentColor: '#22d3ee' },
]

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

/** 子菜单 key → 条目映射表。
 *  key 规则：顶级用模块 id（factions/characters），下级用路径拼接（characters/belka/knights） */
export const SUB_MENUS: Record<string, ModuleConfig[]> = {
  factions: FACTION_ITEMS,
  geography: GEOGRAPHY_ITEMS,
  characters: CHARACTER_ITEMS,
  'characters/belka': BELKA_ITEMS,
  'characters/belka/knights': KNIGHTS_ITEMS,
  politics: [
    { id: 'p_belka', label: '贝尔卡帝国', route: '', geometry: 'icosahedron', color: '#7c3aed', accentColor: '#a78bfa' },
    { id: 'p_naga',  label: '娜迦帝国',   route: '', geometry: 'octahedron',  color: '#ef4444', accentColor: '#f87171' },
  ],
  'politics/belka': [
    { id: 'pb_throne',   label: '贝尔卡王庭', route: '/politics/belka/throne',   geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
    { id: 'pb_ragul',    label: '拉古尔联合', route: '/politics/belka/ragul',    geometry: 'octahedron',  color: '#3b82f6', accentColor: '#60a5fa' },
    { id: 'pb_cloud',    label: '云霄天庭',   route: '/politics/belka/cloud',    geometry: 'torusKnot',   color: '#e2e8f0', accentColor: '#f8fafc' },
    { id: 'pb_grolan',   label: '格罗安',     route: '/politics/belka/grolan',   geometry: 'icosahedron', color: '#10b981', accentColor: '#34d399' },
    { id: 'pb_fenrir',   label: '芬里尔冬巫', route: '/politics/belka/fenrir',   geometry: 'octahedron',  color: '#06b6d4', accentColor: '#22d3ee' },
  ],
  'politics/naga': [],
}
