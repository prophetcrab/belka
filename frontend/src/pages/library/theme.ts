/** 大书库视觉常量：发丝线、等宽/衬线字体、面板基准倾角、四角刻线 */

export const LINE = '206,222,234'
export const CYAN = '103,232,249'
export const MONO = 'Consolas, "SF Mono", monospace'
export const SERIF = '"Noto Serif SC", "SimSun", serif'

/** 面板基准姿态：两板向内微对开（书页感） */
export const BASE = { x: 2.5, y: 7 }

/** 四角发丝刻线 */
export const TICKS: {
  top?: number; left?: number; right?: number; bottom?: number
  bt?: boolean; bb?: boolean; bl?: boolean; br?: boolean
}[] = [
  { top: 7, left: 7, bt: true, bl: true },
  { top: 7, right: 7, bt: true, br: true },
  { bottom: 7, left: 7, bb: true, bl: true },
  { bottom: 7, right: 7, bb: true, br: true },
]
