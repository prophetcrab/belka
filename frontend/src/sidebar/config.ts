import type { ModuleConfig } from '../types'

/** 侧边栏模块定义。
 *  添加新模块只需在此数组加一项。
 *  网格固定 4 列，不足 4 的倍数时自动补空位。 */
export const MODULES: ModuleConfig[] = [
  {
    id: 'world',
    label: '帝国简史',
    route: '/world',
    geometry: 'icosahedron',
    color: '#7c3aed',
    accentColor: '#a78bfa',
  },
  {
    id: 'knights',
    label: '骑士团',
    route: '',
    geometry: 'octahedron',
    color: '#7c3aed',
    accentColor: '#a78bfa',
  },
]

/** 每行图标数 */
export const COLUMNS = 4
