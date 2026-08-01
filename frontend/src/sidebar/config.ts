import type { ModuleConfig } from '../types'

/** 侧边栏模块定义。
 *  添加新模块只需在此数组加一项。
 *  网格固定 4 列，不足 4 的倍数时自动补空位。 */
export const MODULES: ModuleConfig[] = [
  {
    id: 'world',
    label: '综览',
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
  {
    id: 'politics',
    label: '政治结构',
    route: '/politics',
    geometry: 'icosahedron',
    color: '#10b981',
    accentColor: '#34d399',
  },
  {
    id: 'geography',
    label: '地理自然',
    route: '/geography',
    geometry: 'octahedron',
    color: '#84cc16',
    accentColor: '#a3e635',
  },
]

/** 每行图标数 */
export const COLUMNS = 4
