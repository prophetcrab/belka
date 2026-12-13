import { randomStream } from './starField.ts'

const TAU = 2 * Math.PI
const FIELD = 23_000
const GROUPS = 135
const PER_GROUP = 60
const DISTANT = 84

// 视野外围的亮星给尺度提供参照，径向深度不同，沿轨道移动时会错开。
const highlights = [
  // 方向、距离、色表下标、光芒直径
  [-0.385, 0.214, -1, 155, 0, 59],
  [0.349, 0.185, -1, 246, 1, 41],
  [0.218, -0.43, -1, 178, 3, 46],
  [-0.60, -0.34, -1, 214, 2, 48],
  [0.69, -1, -0.42, 185, 0, 49],
  [-0.56, -1, -0.88, 202, 4, 38],
]

// 以初始镜头的正前方为 -Z。五伴星分布在不同天区，按视距投影各自的角直径。
const companions = [
  // 方向、角直径、短长轴比、倾角
  [-0.21, 0.281, -1, 0.143, 0.28, 0.46],
  [0.376, -0.327, -1, 0.088, 0.61, -0.38],
  [-0.98, 0.16, -0.34, 0.21, 0.42, -0.71],
  [0.36, -0.95, -0.24, 0.12, 0.24, -0.26],
  [0.13, 0.45, 0.9, 0.165, 0.72, 0.57],
]

const palette = [
  [0.49, 0.73, 1], [0.8, 0.88, 1], [0.32, 0.55, 1], [1, 0.82, 0.61], [1, 0.53, 0.27],
]

function makeSky() {
  const count = FIELD + GROUPS * PER_GROUP + DISTANT + companions.length + highlights.length
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  // 恒星用像素直径与闪烁相位，星系用角直径与倾角。第三分量为星系轴比。
  const shape = new Float32Array(count * 3)
  const random = randomStream(420)
  let index = 0
  function put(x: number, y: number, z: number, distance: number,
    tint: number[], power: number, size: number, angle: number, ratio = 0) {
    const scale = distance / Math.hypot(x, y, z)
    const j = 3 * index++
    position[j] = x * scale
    position[j + 1] = y * scale
    position[j + 2] = z * scale
    color[j] = tint[0] * power
    color[j + 1] = tint[1] * power
    color[j + 2] = tint[2] * power
    shape[j] = size
    shape[j + 1] = angle
    shape[j + 2] = ratio
  }
  function direction() {
    const a = TAU * random()
    const z = 2 * random() - 1
    const r = Math.sqrt(1 - z*z)
    return [r * Math.cos(a), r * Math.sin(a), z]
  }

  for (let i = 0; i < FIELD; i++) {
    const [x, y, z] = direction()
    const bright = random() ** 6
    const tint = palette[Math.floor(random() * palette.length)]
    const distance = 135 + 490 * random()
    const size = bright > 0.97 ? 17 + 24 * random() : 2.1 + 2.9 * bright
    put(x, y, z, distance, tint, 0.10 + 0.92 * bright, size, TAU * random())
  }
  // 远方密集的小星群与近处明亮的恒星采用不同距离，轨道镜头移动时自然产生视差。
  for (let i = 0; i < GROUPS; i++) {
    const [x, y, z] = direction()
    const radius = 0.012 + 0.077 * random()
    for (let j = 0; j < PER_GROUP; j++) {
      const [u, v, w] = direction()
      const r = radius * random() ** 0.65
      put(x+r*u, y+r*v, z+r*w, 580 + 32 * random(), palette[i % 4],
        0.09 + 0.33 * random() ** 2, 2.3, TAU * random())
    }
  }
  for (const [x, y, z, distance, tint, size] of highlights) {
    put(x, y, z, distance, palette[tint], 1.3, size, TAU * random())
  }
  const split = 3 * index
  // 星系使用可裁剪的面片，恒星保留点精灵。两个缓冲区视图共享同一段内存。
  for (let i = 0; i < DISTANT; i++) {
    const [x, y, z] = direction()
    put(x, y, z, 740, palette[i % 4], 0.16 + 0.33 * random(), 0.016 + random() * 0.036,
      random() * TAU, 0.23 + 0.52 * random())
  }
  for (const [x, y, z, size, ratio, angle] of companions) {
    put(x, y, z, 360, [1, 0.88, 0.78], 1.14, size, angle, ratio)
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
