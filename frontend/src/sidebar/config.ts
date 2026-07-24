import type { ModuleConfig } from '../types'

/** 侧边栏模块定义。
 *  添加新模块只需在此数组加一项。
 *  网格固定 4 列，不足 4 的倍数时自动补空位。 */
export const MODULES: ModuleConfig[] = [
  {
    id: 'world',
    label: '世界观',
    route: '/world',
    geometry: 'icosahedron',
    color: '#7c3aed',
    accentColor: '#a78bfa',
  },
  {
    id: 'factions',
    label: '势力',
    route: '/factions',
    geometry: 'octahedron',
    color: '#06b6d4',
    accentColor: '#22d3ee',
  },
  {
    id: 'characters',
    label: '角色',
    route: '/characters',
    geometry: 'torusKnot',
    color: '#f59e0b',
    accentColor: '#fbbf24',
  },
  { id: 'p1', label: '故事', route: '/stories', geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p2', label: '画廊', route: '/gallery', geometry: 'octahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p3', label: '地图', route: '/map', geometry: 'torusKnot', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p4', label: '编年史', route: '/timeline', geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p5', label: '种族', route: '/races', geometry: 'octahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p6', label: '魔法', route: '/magic', geometry: 'torusKnot', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p7', label: '神器', route: '/artifacts', geometry: 'icosahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p8', label: '组织', route: '/orgs', geometry: 'octahedron', color: '#f59e0b', accentColor: '#fbbf24' },
  { id: 'p9', label: '传说', route: '/legends', geometry: 'torusKnot', color: '#f59e0b', accentColor: '#fbbf24' },
]

/** 每行图标数 */
export const COLUMNS = 4
