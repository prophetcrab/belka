/**
 * 恒星分类表 —— 按真实银河系的恒星统计来定义粒度、颜色与特效。
 *
 * 数据口径（近似，用于视觉，不追求精确）：
 *   - fraction：太阳邻域中该光谱型主序星的数量占比；
 *   - lum：相对太阳的光度（决定它在画面里有多亮/多大）；
 *   - tempK：有效温度范围，颜色由黑体辐射算出，而不是手调；
 *   - size：屏幕上的点径（aSize），这是艺术化参数：
 *     真实半径跨度太大（M 矮星 0.1 R☉ ↔ 红超巨星 1000 R☉），
 *     按真实比例会全部挤成一团，所以这里用「光度感知」的几档来表现。
 *
 * 关键事实：数量上 M 型矮星占约 3/4，但光度贡献几乎全来自极稀有的 O/B 型。
 * 所以画面里应该是「满屏暗红小点 + 零星刺眼蓝白」——这正是真实星空的观感。
 */

export type Population = 'arms' | 'disk' | 'bulge'

export interface StarClass {
  id: string
  label: string
  /** 有效温度范围（K） */
  tempK: [number, number]
  /** 数量占比（太阳邻域近似） */
  fraction: number
  /** 相对太阳光度 */
  lum: number
  /** 屏幕点径范围 */
  size: [number, number]
  /** 点径随光度再放大一点的系数 */
  glow?: number
  /** 使用十字衍射星芒贴图 */
  spikes?: boolean
}

/** 光谱型数据（主序 + 特殊演化阶段） */
export const STAR_CLASSES: StarClass[] = [
  { id: 'O', label: 'O 型蓝巨星', tempK: [30000, 50000], fraction: 0.00003, lum: 1e5, size: [6.0, 9.5], spikes: true },
  { id: 'B', label: 'B 型蓝白星', tempK: [10000, 30000], fraction: 0.0013, lum: 1e3, size: [4.4, 7.0], spikes: true },
  { id: 'A', label: 'A 型白星', tempK: [7500, 10000], fraction: 0.006, lum: 40, size: [2.6, 4.2] },
  { id: 'F', label: 'F 型黄白星', tempK: [6000, 7500], fraction: 0.03, lum: 2.5, size: [2.0, 3.2] },
  { id: 'G', label: 'G 型黄星（类太阳）', tempK: [5200, 6000], fraction: 0.076, lum: 1.0, size: [1.6, 2.5] },
  { id: 'K', label: 'K 型橙星', tempK: [3700, 5200], fraction: 0.12, lum: 0.3, size: [1.2, 1.9] },
  { id: 'M', label: 'M 型红矮星', tempK: [2400, 3700], fraction: 0.765, lum: 0.03, size: [0.8, 1.4] },
  // 演化阶段：数量少，但各自有辨识度
  { id: 'WD', label: '白矮星', tempK: [9000, 30000], fraction: 0.006, lum: 0.001, size: [0.6, 1.0] },
  { id: 'RG', label: '红巨星', tempK: [3000, 4500], fraction: 0.01, lum: 120, size: [3.4, 5.6], glow: 1.4 },
  { id: 'BSG', label: '蓝超巨星', tempK: [15000, 35000], fraction: 0.0001, lum: 3e5, size: [7.0, 10.5], spikes: true },
]

/** 星族配比。
 *
 *  注意：这里用的是「渲染粒子」的配比，不是恒星个数占比。
 *  一颗渲染粒子代表上亿颗恒星，若照真实个数占比（M 型 76%），画面会变成
 *  满屏暗红小点、没有任何亮星；反过来若照真实光度占比，O/B 又会铺满屏。
 *  所以取一个折中：大多数粒子是小而暗的 K/M，少量 G/F，极少数 A/B/O 负责亮点。
 *  真实占比仍然写在 STAR_CLASSES.fraction 里，供文档与后续校准。 */
const POPULATION_WEIGHTS: Record<Population, Record<string, number>> = {
  arms: { O: 2, B: 12, A: 40, F: 120, G: 220, K: 280, M: 320, WD: 3, RG: 3, BSG: 0.5 },
  disk: { O: 0, B: 2, A: 15, F: 70, G: 200, K: 300, M: 400, WD: 10, RG: 20, BSG: 0 },
  bulge: { O: 0, B: 0, A: 5, F: 25, G: 90, K: 240, M: 540, WD: 15, RG: 80, BSG: 0 },
}

const BY_ID = new Map(STAR_CLASSES.map(c => [c.id, c]))

// ── 黑体色温 → RGB（Tanner Helland 近似），比手挑颜色更可信 ──
function blackbodyRGB(tempK: number): [number, number, number] {
  const t = tempK / 100
  let r: number
  let g: number
  let b: number

  if (t <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(t) - 161.1195681661
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492)
    b = 255
  }

  const clamp = (v: number) => Math.max(0, Math.min(255, v)) / 255
  return [clamp(r), clamp(g), clamp(b)]
}

const COLOR_CACHE = new Map<string, [number, number, number]>()

function colorOf(cls: StarClass): [number, number, number] {
  const key = cls.id
  let c = COLOR_CACHE.get(key)
  if (!c) {
    // 取温度范围中点，按对数取（恒星的温度跨度是对数尺度）
    const [lo, hi] = cls.tempK
    const mid = Math.sqrt(lo * hi)
    c = blackbodyRGB(mid)
    COLOR_CACHE.set(key, c)
  }
  return c
}

/** 点径整体缩放：表里是「相对大小」，实际像素还取决于盘面密度。
 *  15 万颗粒子的密度下，0.55 倍才能既保留 O/B 与 M 的尺寸层级、又不糊成 bokeh。 */
const SIZE_SCALE = 0.42

/** 按星族权重抽一颗星 */
export function sampleStar(pop: Population): { size: number; r: number; g: number; b: number; spikes: boolean; id: string } {
  const weights = POPULATION_WEIGHTS[pop]
  const entries = Object.entries(weights).filter(([, w]) => w > 0)
  const total = entries.reduce((s, [, w]) => s + w, 0)
  let acc = Math.random() * total
  let picked = entries[entries.length - 1][0]
  for (const [id, w] of entries) {
    acc -= w
    if (acc <= 0) { picked = id; break }
  }

  const cls = BY_ID.get(picked)!
  const [cr, cg, cb] = colorOf(cls)

  // 点径：类内随机；红巨星按 glow 再放大一点
  const size = (cls.size[0] + Math.random() * (cls.size[1] - cls.size[0])) * (cls.glow ?? 1) * SIZE_SCALE

  // 亮度：数量多的暗星不该和亮星一样白，这里让暗星按光度压暗
  const lumFactor = Math.max(0.12, Math.min(1.6, 0.35 + 0.22 * Math.log10(cls.lum + 1e-6)))
  return {
    size,
    r: cr * lumFactor,
    g: cg * lumFactor,
    b: cb * lumFactor,
    spikes: !!cls.spikes,
    id: cls.id,
  }
}

/** 取某光谱型的代表性颜色（给编辑器/图例用） */
export function starColor(id: string): string {
  const cls = BY_ID.get(id)
  if (!cls) return '#ffffff'
  const [r, g, b] = colorOf(cls)
  const hex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}
