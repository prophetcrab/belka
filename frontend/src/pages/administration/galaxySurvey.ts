import { DISK_WIDTH, getCatalogue, isDiskSample, KIND, LIGHT_YEARS_PER_UNIT } from '../../galaxy/starField.ts'
import type { StarRegion } from '../../types/map.ts'
import { bounds } from './mapGeometry.ts'

// 八星区沿边界拼合。用未缩放的 XZ 平面坐标与可见主盘参考圆比较。
export function projectedShare(regions: StarRegion[]) {
  let area = 0
  for (const { controlPoints: ring } of regions) {
    if (ring.length < 3) continue
    let twice = 0
    let [a, b] = ring[ring.length - 1]
    for (const [x, y] of ring) {
      twice += a * y - b * x
      a = x
      b = y
    }
    area += Math.abs(twice) / 2
  }
  return area / (Math.PI * (DISK_WIDTH / 2) ** 2)
}

function footprint(region: StarRegion) {
  const ring = region.controlPoints
  const { left, right, top, bottom } = bounds(ring)
  return (x: number, y: number) => {
    if (x < left || x > right || y < top || y > bottom) return false
    let inside = false
    let a = ring[ring.length - 1]
    for (const b of ring) {
      if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) inside = !inside
      a = b
    }
    return inside
  }
}

// 统计正投影落点，每个光源最多计一次。星云、反射云与遗迹不重复计为恒星。
export function stellarSurvey(regions: StarRegion[]) {
  const tests = regions.filter(r => r.controlPoints.length >= 3).map(footprint)
  const { position, kind } = getCatalogue()
  const disk = { inside: 0, total: 0 }
  const all = { inside: 0, total: 0 }
  const radius = 100_000 / LIGHT_YEARS_PER_UNIT
  let central = 0
  for (let i = 0; i < kind.length; i++) {
    if (kind[i] !== KIND.star && kind[i] !== KIND.beacon) continue
    const x = position[i * 3], y = position[i * 3 + 2]
    if (x * x + y * y < radius * radius) central++
    const hit = Number(tests.some(contains => contains(x, y)))
    all.total++
    all.inside += hit
    if (isDiskSample(i)) {
      disk.total++
      disk.inside += hit
    }
  }
  const inner = { sample: central / all.total, area: (radius / (DISK_WIDTH / 2)) ** 2 }
  return { disk, all, inner, area: projectedShare(regions) }
}
