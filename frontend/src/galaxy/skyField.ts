import { randomStream } from './starField.ts'

const TAU = 2 * Math.PI
const FIELD = 21_640
const GROUPS = 134
const PER_GROUP = 60
const DISTANT = 84

// 视野外围的亮星给尺度提供参照，径向深度不同，沿轨道移动时会错开。
const highlights = [
  // 方向、距离、色表下标、光芒直径
  [-0.414, 0.269, -1, 155, 0, 29],
  [0.349, 0.185, -1, 246, 1, 23],
  [0.218, -0.43, -1, 178, 3, 26],
  [-0.60, -0.34, -1, 214, 2, 28],
  [0.69, -1, -0.42, 185, 0, 24],
  [-0.56, -1, -0.88, 202, 4, 21],
]

// 假想一次掠过 M34 的潮汐剥离。以受扰伴星系为原点，偏移用视线深度的倍数表示。
// 老恒星沿弧线向两侧散开，富含气体的一端只在几处稠密的气体结内形成年轻星团。
const companionDistance = 360
const source = [-0.21, 0.281, -1]
const depth = companionDistance / Math.hypot(...source)
const slope = 0.43, bend = 1.54
const spine = (x: number) => x * (slope - bend * x)
const nurseries = [
  // 沿尾迹的位置、横向偏移、星团尺度、相对电离强度
  [0.065, -0.002, 0.0035, 0.38],
  [0.107, -0.011, 0.010, 1.0],
  [0.121, -0.006, 0.005, 0.48],
  [0.187, -0.010, 0.004, 0.51],
  [0.231, -0.028, 0.008, 0.2],
].map(([x, dy, radius, power]) => [x, spine(x) + dy, radius, power])

export const tide = {
  center: source.map(v => v * depth), slope, bend, nurseries,
}
const STREAM_STARS = 1150
const CLUSTER_STARS = 42

// 下方的疏散星协。云壁和星协共用局部坐标，弧面向左上方敞开。
export const association = [42, -184, -555]

// 以初始镜头的正前方为 -Z。五伴星分布在不同天区，按视距投影各自的角直径。
const companions = [
  // 方向、角直径、短长轴比、倾角
  [...source, 0.143, 0.28, Math.atan(slope)],
  [0.376, -0.327, -1, 0.088, 0.61, -0.38],
  [-0.98, 0.16, -0.34, 0.21, 0.42, -0.71],
  [0.36, -0.95, -0.24, 0.12, 0.24, -0.26],
  [0.13, 0.45, 0.9, 0.165, 0.72, 0.57],
]

const palette = [
  [0.64, 0.78, 1], [0.87, 0.92, 1], [0.52, 0.68, 1], [1, 0.86, 0.71], [1, 0.68, 0.48],
]

function makeSky() {
  const tideCount = STREAM_STARS + CLUSTER_STARS * nurseries.length
  const count = FIELD + tideCount + (GROUPS + 1) * PER_GROUP + DISTANT + companions.length + highlights.length
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  // 恒星用像素直径与闪烁相位，星系用角直径与倾角。第三分量为星系轴比。
  const shape = new Float32Array(count * 3)
  const random = randomStream(420)
  let index = 0
  function put(x: number, y: number, z: number,
    tint: number[], power: number, size: number, angle: number, ratio = 0) {
    const j = 3 * index++
    position[j] = x
    position[j + 1] = y
    position[j + 2] = z
    color[j] = tint[0] * power
    color[j + 1] = tint[1] * power
    color[j + 2] = tint[2] * power
    shape[j] = size
    shape[j + 1] = angle
    shape[j + 2] = ratio
  }
  function radial(x: number, y: number, z: number, distance: number,
    tint: number[], power: number, size: number, angle: number, ratio = 0) {
    const scale = distance / Math.hypot(x, y, z)
    put(x * scale, y * scale, z * scale, tint, power, size, angle, ratio)
  }
  function direction() {
    const a = TAU * random()
    const z = 2 * random() - 1
    const r = Math.sqrt(1 - z*z)
    return [r * Math.cos(a), r * Math.sin(a), z]
  }

  // 从原有远景星表中划出潮汐流的点数。单独取样，其他天区的分布不随星团参数变化。
  const sample = randomStream(153)
  function member(x: number, y: number, young: boolean) {
    const [cx, cy, cz] = tide.center
    const light = sample() ** 4
    put(cx + x * depth, cy + y * depth, cz, young ? palette[0] : palette[3],
      young ? 0.09 + 0.32 * light : 0.023 + 0.13 * light, 1.7 + light, TAU * sample())
  }
  for (let i = 0; i < STREAM_STARS; i++) {
    const x = (sample() - sample()) * 0.325
    const scatter = (sample() + sample() + sample() - 1.5) * (0.021 + 0.17 * Math.abs(x))
    member(x, spine(x) + scatter, false)
  }
  for (const [x, y, radius] of nurseries) {
    for (let i = 0; i < CLUSTER_STARS; i++) {
      const theta = TAU * sample(), r = radius * 1.25 * sample() ** 1.3
      member(x + r * Math.cos(theta), y + 0.7 * r * Math.sin(theta), true)
    }
  }

  for (let i = 0; i < FIELD; i++) {
    const [x, y, z] = direction()
    const bright = random() ** 6
    const tint = palette[Math.floor(random() * palette.length)]
    const distance = 135 + 490 * random()
    const size = bright > 0.97 ? 15 + 10 * random() : 1.8 + 2.5 * bright
    radial(x, y, z, distance, tint, 0.078 + 0.77 * bright, size, TAU * random())
  }
  // 远方密集的小星群与近处明亮的恒星采用不同距离，轨道镜头移动时自然产生视差。
  for (let i = 0; i < GROUPS; i++) {
    const [x, y, z] = direction()
    const radius = 0.012 + 0.077 * random()
    for (let j = 0; j < PER_GROUP; j++) {
      const [u, v, w] = direction()
      const r = radius * random() ** 0.65
      radial(x+r*u, y+r*v, z+r*w, 580 + 32 * random(), palette[i % 4],
        0.09 + 0.33 * random() ** 2, 2.3, TAU * random())
    }
  }
  for (let i = 0; i < PER_GROUP; i++) {
    const [x, y, z] = association
    const a = TAU * sample(), r = 23 * sample() ** 0.72
    const hot = i < 4
    put(x + r * Math.cos(a), y + 0.7 * r * Math.sin(a), z + 6 * (sample() - 0.5),
      hot ? palette[0] : palette[1], hot ? 0.92 : 0.08 + 0.23 * sample(), hot ? 4.8 : 2, TAU * sample())
  }
  for (const [x, y, z, distance, tint, size] of highlights) {
    radial(x, y, z, distance, palette[tint], 1.3, size, TAU * random())
  }
  const split = 3 * index
  // 星系使用可裁剪的面片，恒星保留点精灵。两个缓冲区视图共享同一段内存。
  for (let i = 0; i < DISTANT; i++) {
    const [x, y, z] = direction()
    radial(x, y, z, 740, palette[i % 4], 0.16 + 0.33 * random(), 0.016 + random() * 0.036,
      random() * TAU, 0.23 + 0.52 * random())
  }
  for (const [x, y, z, size, ratio, angle] of companions) {
    radial(x, y, z, companionDistance, [1, 0.88, 0.78], 0.94, size, angle, ratio)
  }
  function segment(start: number, end: number) {
    return {
      position: position.subarray(start, end),
      color: color.subarray(start, end),
      shape: shape.subarray(start, end),
    }
  }
  return { stars: segment(0, split), galaxies: segment(split, 3 * count) }
}

let sky: ReturnType<typeof makeSky> | undefined

export function getSky() {
  return sky ??= makeSky()
}
