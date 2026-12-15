import { getCatalogue, KIND, randomStream } from './starField.ts'

export const SYSTEM = { wolfRayet: 0, protostar: 1, pulsar: 2, binary: 3, blackHole: 4 } as const
type SystemKind = typeof SYSTEM[keyof typeof SYSTEM]

/** 单独采样少量可辨认的特殊天体，保持原星表的随机序列不变。 */
export function makeSystems(stars = getCatalogue()) {
  const random = randomStream(4712)
  const layout = randomStream(319)
  const positions: number[] = [], axes: number[] = [], params: number[] = []
  const turn = () => random() * Math.PI * 2

  function place(kind: SystemKind, x: number, y: number, z: number, size: number) {
    // 只排除近乎重合的光源，保留星协中的相邻天体。
    const r = Math.hypot(x, z)
    if (r < 2.35 || r > 7.6) return false
    for (let i = 0; i < positions.length; i += 3) {
      if (Math.hypot(x - positions[i], z - positions[i + 2]) < 0.42) return false
    }
    const azimuth = turn(), cos = 2 * random() - 1
    const sin = Math.sqrt(1 - cos * cos)
    positions.push(x, y, z)
    axes.push(sin * Math.cos(azimuth), cos, sin * Math.sin(azimuth))
    // 天体类型、参考像素直径、相位和相对亮度。
    params.push(kind, size * (0.78 + random() * 0.36), turn(), 0.52 + random() * 0.5)
    return true
  }

  const p = stars.position
  function clouds(host: number) {
    const ids: number[] = []
    for (let i = stars.kind.indexOf(host); i >= 0; i = stars.kind.indexOf(host, i + 1)) ids.push(i)
    return ids.sort((a, b) => stars.size[b] - stars.size[a])
  }
  // 选两处较大的遗迹，沿已有的星协形成一主一次两处聚集。没有相应母云就留空。
  const ionized = clouds(KIND.hii)
  const reflection = clouds(KIND.reflection)
  let groups = 0
  for (const remnant of clouds(KIND.remnant)) {
    const x = p[3 * remnant], z = p[3 * remnant + 2]
    if (!place(SYSTEM.pulsar, x, p[3 * remnant + 1], z, 34)) continue
    const primary = groups === 0
    const nearby = (i: number) => Math.hypot(p[3 * i] - x, p[3 * i + 2] - z) < (primary ? 2.15 : 1.35)
    if (primary) {
      for (const i of ionized) {
        const j = 3 * i
        if (nearby(i) && place(SYSTEM.wolfRayet, p[j], p[j + 1], p[j + 2], 30)) break
      }
    }
    let remaining = primary ? 2 : 1
    for (const i of reflection) {
      if (!nearby(i)) continue
      const j = 3 * i
      const offset = stars.size[i] / 96 * 1.6
      const angle = layout() * Math.PI * 2
      const px = p[j] + offset * Math.cos(angle)
      const pz = p[j + 2] + offset * Math.sin(angle)
      if (place(SYSTEM.protostar, px, p[j + 1], pz, 29)) remaining--
      if (!remaining) break
    }
    if (++groups === 2) break
  }

  // 由已有星群决定采样密度，避开在稀疏的臂间地带均匀撒点。
  function inDisk(kind: SystemKind, count: number, diameter: number) {
    for (let i = 0; i < 200 && count; i++) {
      const index = Math.floor(layout() * stars.kind.length)
      const j = index * 3
      if (stars.kind[index] !== KIND.star || Math.abs(p[j + 1]) > 0.25) continue
      // 在采样星附近小范围偏移，避免原星点透过吸积盘或落在双星正中。
      const angle = layout() * Math.PI * 2
      const x = p[j] + 0.12 * Math.cos(angle)
      const z = p[j + 2] + 0.12 * Math.sin(angle)
      if (place(kind, x, p[j + 1], z, diameter)) count--
    }
  }
  inDisk(SYSTEM.blackHole, 1, 30)
  inDisk(SYSTEM.binary, 3, 21)
  return {
    position: new Float32Array(positions),
    axis: new Float32Array(axes),
    params: new Float32Array(params),
  }
}
