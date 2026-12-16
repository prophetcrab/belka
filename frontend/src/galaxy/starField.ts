import { pickStar } from './stellar.ts'

/** 50 万光年的可见盘直径映射到编辑器的 18 个单位。 */
export const DISK_WIDTH = 18
export const LIGHT_YEARS_PER_UNIT = 500_000 / DISK_WIDTH
const THIN_HEIGHT = 1750 / LIGHT_YEARS_PER_UNIT
const THICK_HEIGHT = 6700 / LIGHT_YEARS_PER_UNIT
export const KIND = { star: 0, beacon: 1, hii: 2, reflection: 3, planetary: 4, remnant: 5 } as const
export const ARMS = [
  { angle: 0.15, twist: 2.30, end: 8.1, strength: 1 },
  { angle: 1.76, twist: 2.14, end: 6.6, strength: 0.38 },
  { angle: 3.28, twist: 2.24, end: 7.8, strength: 0.93 },
  { angle: 4.98, twist: 2.17, end: 6.9, strength: 0.42 },
]

export function randomStream(seed: number) {
  // Mulberry32。独立随机序列使画面可重现，不影响页面其它动画。
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function armAngle(i: number, r: number) {
  const a = ARMS[i]
  return a.angle + a.twist * Math.log(r) + 0.10 * Math.sin(1.65 * r + a.angle)
}

const TAU = Math.PI * 2

// 不同方位上薄盘逐渐变稀的位置。星表和星光贴图共享此轮廓，跨过 2π 时连续。
export const OUTER_SHEAR = 0.21
export const OUTER_RADII = [
  7.4, 7.1, 7.9, 8.6, 8.2, 7.6, 8.1, 7.2,
  6.6, 6.9, 7.7, 7.4, 7.6, 6.8, 6.4, 7.0,
  7.3, 8.3, 8.1, 7.1, 7.6, 7.9, 7.3, 6.8,
  7.2, 7.0, 6.4, 6.9, 7.8, 8.6, 8.4, 7.9,
]

function outerRadius(theta: number) {
  const turns = theta / TAU
  const u = (turns - Math.floor(turns)) * OUTER_RADII.length
  const i = Math.floor(u), t = u - i
  return OUTER_RADII[i] * (1 - t) + OUTER_RADII[(i + 1) % OUTER_RADII.length] * t
}

// 从原有盘面粒子中划出一部分描出旋臂，保持星表总量不变。
const ARM = 17_000
const DISK = 178_000 - ARM
const BULGE = 12_000
const HALO = 3_200
const CLUSTERS = 106
const MEMBERS = 52
const BEACONS = 32
const PLANETARY = 46
const REMNANTS = 15
const TOTAL = DISK + BULGE + ARM + HALO + CLUSTERS * (MEMBERS + 2) + BEACONS + PLANETARY * 2 + REMNANTS

// 与建表顺序一致。星盘统计只含弥散星盘和旋臂，排除单独加密的星协和信标。
export function isDiskSample(index: number) {
  const firstArm = DISK + HALO + BULGE
  return index < DISK || (index >= firstArm && index < firstArm + ARM)
}

export function makeCatalogue() {
  const position = new Float32Array(TOTAL * 3)
  const color = new Float32Array(TOTAL * 3)
  const size = new Float32Array(TOTAL)
  const kind = new Uint8Array(TOTAL)
  const random = randomStream(18035)
  // 独立序列使调整外缘时内盘、核球和星云的位置保持不变。
  const fringe = randomStream(27813)
  const armWeight = ARMS.reduce((sum, a) => sum + a.strength, 0)
  function pickArm() {
    let t = random() * armWeight
    for (let i = 0; i < ARMS.length; i++) {
      t -= ARMS[i].strength
      if (t < 0) return i
    }
    return ARMS.length - 1
  }
  let n = 0
  function gaussian() {
    return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random())
  }
  function point(x: number, y: number, z: number, r: number, g: number, b: number, diameter: number, type = 0) {
    const j = n * 3
    position[j] = x
    position[j + 1] = y
    position[j + 2] = z
    color[j] = r
    color[j + 1] = g
    color[j + 2] = b
    size[n] = diameter
    kind[n++] = type
  }
  function star(x: number, y: number, z: number, pop: keyof typeof pickStar, gain: number) {
    const c = pickStar[pop](random())
    // 外缘收紧亮星光斑，亮度集中在星核，亚像素星点仍交给着色器做覆盖率补偿。
    const outer = Math.max(0, Math.min(1, (x * x + z * z - 5 ** 2) / (7 ** 2 - 5 ** 2)))
    const d = (c.min + random() * c.spread) * (1 - 0.15 * outer)
    const light = gain * (0.7 + 0.6 * random()) * (1 + 0.54 * outer)
    point(x, y, z, c.r * light, c.g * light, c.b * light, d, pop === 'beacon' ? KIND.beacon : KIND.star)
  }

  // 面密度 exp(-r/h) 对应径向概率 r·exp(-r/h)。用两个指数变量之和避免中心奇点。
  function diskRadius(scale: number) {
    let r: number
    do { r = -scale * Math.log((1 - random()) * (1 - random())) } while (r > 8.8)
    return r
  }
  // 短支臂沿旋转方向散开，宽度和长度各异，末梢由离散的年轻星组成。
  const spurs = Array.from({ length: 36 }, (_, i) => {
    const arm = i % ARMS.length
    const r = ARMS[arm].end - 1.8 + fringe() * 1.6
    return {
      r, theta: armAngle(arm, r) + (fringe() - 0.5) * 0.85,
      length: 0.22 + fringe() * 0.83, width: 0.16 + fringe() * 0.22,
      twist: 0.10 + fringe() * 0.31,
    }
  })
  for (let i = 0; i < DISK; i++) {
    const thick = random() < 0.10
    let r = diskRadius(thick ? 1.5 : 1.95)
    let theta = random() * TAU
    const height = gaussian() * (thick ? THICK_HEIGHT : THIN_HEIGHT + r * 0.007)
    if (r > 5.3 && !thick) {
      const reach = outerRadius(theta - OUTER_SHEAR * (r - 6))
      const thinning = Math.max(0, Math.min(1, (r - reach + 1.1) / 1.6))
      if (fringe() < thinning * 0.28) {
        const spur = spurs[Math.floor(fringe() * spurs.length)]
        const t = fringe() ** 1.5
        // 径向也要弥散，否则接近切向的支臂会挤成一条光线。
        const scatter = spur.width * (0.80 + 0.74 * t)
        const center = spur.r + t * spur.length
        r = center + (fringe() + fringe() - 1) * Math.min(scatter, DISK_WIDTH / 2 - center)
        theta = spur.theta + t * spur.twist + (fringe() + fringe() - 1) * scatter / r
        star(r * Math.cos(theta), height * 0.68, r * Math.sin(theta), 'young', 0.74 - 0.39 * t)
        continue
      }
      // 以稀疏亮星打破统一的径向淡出，残余星晕仍连贯。
      const gain = fringe() < thinning ? 0.08 : 0.64 + 0.07 * Math.min(1, r - 5.3)
      star(r * Math.cos(theta), height, r * Math.sin(theta), 'thin', gain)
      continue
    }
    star(Math.cos(theta) * r, height, Math.sin(theta) * r, thick ? 'thick' : 'thin', 0.64 * Math.min(1, (8.8 - r) / 2))
  }
  // 稀疏老年星晕。均匀抽取极角的余弦，避免极区堆积。
  for (let i = 0; i < HALO; i++) {
    const r = 0.6 + 8.2 * random() ** 2
    const cos = 2 * random() - 1
    const rho = r * Math.sqrt(1 - cos * cos)
    const theta = random() * TAU
    star(rho * Math.cos(theta), 0.72 * r * cos, rho * Math.sin(theta), 'halo', 0.34)
  }
  // 立体核球，外层拉成长棒，朝向主臂的根部。
  for (let i = 0; i < BULGE; i++) {
    const s = 0.14 + 0.58 * random()
    const x = gaussian() * s, z = gaussian() * s * 0.61
    star(x - z * 0.25, gaussian() * s * 0.34, z + x * 0.25, 'bulge', 0.38)
  }
  for (let i = 0; i < ARM; i++) {
    const arm = pickArm()
    const a = ARMS[arm]
    const r = 0.82 + random() * (a.end - 0.82)
    const theta = armAngle(arm, r) + gaussian() * (0.105 + 0.21 / r)
    const light = (0.87 + 0.13 * Math.sin(r * 4 + arm)) * Math.min(1, a.end - r)
    star(r * Math.cos(theta), gaussian() * THIN_HEIGHT, r * Math.sin(theta), 'young', light)
  }
  // 让年轻星协沿旋臂形成疏密相间的亮结，保留一部分独立的臂间星协。
  for (let i = 0; i < CLUSTERS; i++) {
    const arm = pickArm()
    const r = 1.15 + random() * (ARMS[arm].end - 1.55)
    const theta = random() < 0.72 ? armAngle(arm, r) + gaussian() * 0.12 : random() * TAU
    const x = r * Math.cos(theta), z = r * Math.sin(theta), y = gaussian() * 0.046
    const spread = 0.045 + random() * 0.13
    for (let j = 0; j < MEMBERS; j++) {
      star(x + gaussian() * spread, y + gaussian() * 0.028, z + gaussian() * spread, 'young', 0.94)
    }
    const light = 0.085 + random() * 0.21
    if (random() < 0.58) {
      star(x, y, z, 'ionizing', 1.15)
      point(x, y, z, light * 0.87, light * 0.22, light * 0.32, spread * 87, KIND.hii)
    } else {
      star(x, y, z, 'illuminating', 1.25)
      point(x, y, z, light * 0.24, light * 0.52, light, spread * 96, KIND.reflection)
    }
    // 大质量恒星爆炸后的激波壳偏离星协中心。
    if (i < REMNANTS) {
      point(x + gaussian() * spread, y, z + gaussian() * spread, 0.15, 0.056, 0.042, 2.5 + random() * 4.5, KIND.remnant)
    }
  }
  // 中低质量恒星抛出的外壳和高温裸核同心，分布比新生星协厚。
  for (let i = 0; i < PLANETARY; i++) {
    const r = diskRadius(1.6), theta = random() * TAU
    const x = r * Math.cos(theta), z = r * Math.sin(theta), y = gaussian() * THICK_HEIGHT
    star(x, y, z, 'stellarCore', 0.86)
    point(x, y, z, 0.032, 0.125, 0.102, 0.75 + random() * 1.8, KIND.planetary)
  }
  for (let i = 0; i < BEACONS; i++) {
    const r = 1.4 + random() * 5.7
    const theta = random() * TAU
    star(r * Math.cos(theta), gaussian() * THIN_HEIGHT, r * Math.sin(theta), 'beacon', 1.9)
  }
  return { position, color, size, kind }
}

// 保存一份只读 CPU 星表，首页、编辑器、StrictMode 二次挂载共用。GPU 缓冲仍归各自的 Canvas 管理。
let catalogue: ReturnType<typeof makeCatalogue> | undefined
export function getCatalogue() {
  return catalogue ??= makeCatalogue()
}
