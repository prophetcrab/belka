export type Point = { x: number; y: number }
export type Cell = Point & { polygon: number[][] }
export type Projection = Point & { scale: number; detail: number }

export const MAX_ZOOM = 16

// 统一按像素处理触控板和以行、页为单位的滚轮，限制单次缩放幅度。
export function wheelFactor({ deltaY, deltaMode }: Pick<WheelEvent, 'deltaY' | 'deltaMode'>, height: number) {
  const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? height : 1
  const delta = Math.max(-240, Math.min(240, deltaY * unit))
  return Math.exp(-delta * .0025)
}

// 两级地图共用世界坐标。平移与缩放使用同一进度，任意地标在屏幕上都沿直线移动。
export function flyBetween(from: Projection, to: Projection, time: number): Projection {
  if (time <= 0) return from
  if (time >= 1) return to
  const t = time * time * (3 - 2 * time)
  const scale = from.scale * (to.scale / from.scale) ** t
  const k = Math.abs(to.scale - from.scale) < 1e-6 ? t : (scale - from.scale) / (to.scale - from.scale)
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k,
    scale,
    detail: from.detail + (to.detail - from.detail) * t,
  }
}

// 两侧星区共享的线段只描一次，单侧线段组成帝国外沿。保留星图坐标精度。
export function sectorBorders(outlines: number[][][]) {
  const edges = new Map<string, string>()
  const inner: string[] = []
  for (const points of outlines) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i].join(','), b = points[(i + 1) % points.length].join(',')
      if (a === b) continue
      const key = a < b ? a + '/' + b : b + '/' + a
      const line = 'M' + a + 'L' + b
      if (edges.delete(key)) inner.push(line)
      else edges.set(key, line)
    }
  }
  return { outer: [...edges.values()].join(''), inner: inner.join('') }
}

export function bounds(points: number[][]) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...ys), bottom = Math.max(...ys)
  return { left, top, right, bottom, width: right - left, height: bottom - top,
    x: (left + right) / 2, y: (top + bottom) / 2 }
}

// 在凹形星区内寻找远离边界、能容纳横排地名的位置。
export function labelPoint(points: number[][]) {
  const box = bounds(points)
  let best = -1, result = { x: box.x, y: box.y }
  for (let i = 0; i < 36; i++) for (let j = 0; j < 36; j++) {
    const x = box.left + (i + .5) * box.width / 36
    const y = box.top + (j + .5) * box.height / 36
    let inside = false, distance = Infinity
    let [a, b] = points[points.length - 1]
    for (const [c, d] of points) {
      if ((b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b)) inside = !inside
      const dx = c - a, dy = (d - b) * 1.7
      const u = x - a, v = (y - b) * 1.7
      const t = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)))
      distance = Math.min(distance, (u - dx * t) ** 2 + (v - dy * t) ** 2)
      a = c
      b = d
    }
    if (inside && distance > best) {
      best = distance
      result = { x, y }
    }
  }
  return result
}
