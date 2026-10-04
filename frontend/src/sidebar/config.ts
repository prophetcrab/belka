import type { ModuleConfig } from '../types'

/** 侧边栏模块定义。
 *  添加新模块只需在此数组加一项。
 *  网格固定 4 列，不足 4 的倍数时自动补空位。 */
export const MODULES: ModuleConfig[] = [
  {
    id: 'world',
    label: '帝国简史',
    route: '',
    geometry: 'icosahedron',
    color: '#7c3aed',
    accentColor: '#a78bfa',
    docCode: '史·023',
  },
  {
    id: 'knights',
    label: '骑士团',
    route: '',
    geometry: 'octahedron',
    color: '#7c3aed',
    accentColor: '#a78bfa',
  },
  {
    id: 'species',
    label: '物种库',
    route: '',
    geometry: 'torusKnot',
    color: '#10b981',
    accentColor: '#34d399',
  },
  {
    id: 'library',
    label: '大书库',
    route: '',
    geometry: 'icosahedron',
    color: '#eab308',
    accentColor: '#facc15',
  },
  {
    id: 'gallery',
    label: '画廊',
    route: '',
    geometry: 'gallery',
    color: '#ec4899',
    accentColor: '#f472b6',
  },
]

/** 每行图标数 */
export const COLUMNS = 4
