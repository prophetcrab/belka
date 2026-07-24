import type { GalaxyPreset, GalaxyStyleId } from '../types'

/** 写实螺旋星系 */
const realistic: GalaxyPreset = {
  id: 'realistic',
  label: '写实螺旋',
  coreColor: '#f0e6ff',
  coreGlowColor: '#b8a9ff',
  armColors: ['#c4b5fd', '#a78bfa', '#7c3aed'],
  bgColor: '#020010',
  particleCount: 15000,
  armCount: 4,
  spiralTightness: 0.45,
  bloomIntensity: 1.5,
  bloomRadius: 0.6,
  nebulaColor: '#8b5cf6',
  nebulaCount: 2000,
  effectMode: 'nebula',
}

/** 赛博科幻星图 */
const cyberpunk: GalaxyPreset = {
  id: 'cyberpunk',
  label: '赛博科幻',
  coreColor: '#ffffff',
  coreGlowColor: '#00f0ff',
  armColors: ['#00e5ff', '#d500f9', '#ff1744'],
  bgColor: '#000008',
  particleCount: 8000,
  armCount: 6,
  spiralTightness: 0.3,
  bloomIntensity: 2.0,
  bloomRadius: 0.8,
  nebulaColor: '#00e5ff',
  nebulaCount: 1500,
  effectMode: 'grid',
}

/** 奇幻魔法星云 */
const fantasy: GalaxyPreset = {
  id: 'fantasy',
  label: '奇幻魔法',
  coreColor: '#fff8e7',
  coreGlowColor: '#ffb74d',
  armColors: ['#ffcc80', '#f48fb1', '#ce93d8'],
  bgColor: '#05001a',
  particleCount: 10000,
  armCount: 3,
  spiralTightness: 0.55,
  bloomIntensity: 1.0,
  bloomRadius: 0.5,
  nebulaColor: '#ffab91',
  nebulaCount: 3000,
  effectMode: 'sparkles',
}

/** 风格预设映射表 */
export const PRESETS: Record<GalaxyStyleId, GalaxyPreset> = {
  realistic,
  cyberpunk,
  fantasy,
}

/** 所有预设列表（用于 UI 切换） */
export const PRESET_LIST: GalaxyPreset[] = [realistic, cyberpunk, fantasy]

/** 默认风格 */
export const DEFAULT_STYLE: GalaxyStyleId = 'realistic'
