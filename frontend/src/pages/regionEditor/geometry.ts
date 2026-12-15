export type Point = [number, number]
export type Borders = Record<string, Point[]>
export type Snapshot = { vertices: Point[]; index: number | null; borders: Borders }
export type History = { past: Snapshot[]; future: Snapshot[] }

export const LIMIT = 7.5
const steps = 80

export function mapPoint(x: number, z: number, snap = false): Point {
  const round = (v: number) => Number(Math.max(-LIMIT, Math.min(LIMIT, v)).toFixed(snap ? 1 : 2))
  return [round(x), round(z)]
}

export function changePoint(vertices: Point[], index: number, point: Point) {
  const [x, z] = vertices[index]
  return x === point[0] && z === point[1] ? vertices : vertices.map((p, i) => i === index ? point : p)
}

function same(a: Point, b: Point) {
  return a[0] === b[0] && a[1] === b[1]
}

// 只联动同一国家内已重合的顶点或整条边，支持反向和跨首尾的共边。
export function linkBorders(borders: Borders, before: Point[], after: Point[], at: number): Borders {
  const next = { ...borders }
  const n = before.length
  if (n < 3) return next
  const prev = before[(at + n - 1) % n]
  const current = before[at % n]
  for (const [id, path] of Object.entries(borders)) {
    if (path.length < 3) continue
    if (after.length > n) {
      const i = path.findIndex((p, j) => {
        const end = path[(j + 1) % path.length]
        return (same(p, prev) && same(end, current)) || (same(p, current) && same(end, prev))
      })
      if (i >= 0) next[id] = [...path.slice(0, i + 1), after[at], ...path.slice(i + 1)]
    } else {
      const i = path.findIndex(p => same(p, current))
      if (i < 0) continue
      next[id] = after.length < n ? path.filter((_, j) => j !== i) : changePoint(path, i, after[at])
    }
  }
  return next
}

export function record(history: History, current: Snapshot): History {
  return { past: [...history.past.slice(1 - steps), current], future: [] }
}

export function travel(history: History, current: Snapshot, redo: boolean) {
  const { past, future } = history
  const from = redo ? future : past
  if (!from.length) return
  return {
    next: from[from.length - 1],
    history: redo
      ? { past: [...past, current], future: future.slice(0, -1) }
      : { past: past.slice(0, -1), future: [...future, current] },
  }
}

export function bounds(points: Point[]) {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...zs), bottom = Math.max(...zs)
  return { x: (left + right) / 2, z: (top + bottom) / 2, width: right - left, height: bottom - top }
}

// 从多条水平扫描线的内部区间选取标注位置，避免凹形星区的名称落在邻区。
export function labelPoint(points: Point[]): Point {
  const box = bounds(points)
  let best = points[0], score = 0
  for (let i = -8; i <= 8; i++) {
    const z = box.z + box.height * i / 18
    const cuts: number[] = []
    points.forEach(([x1, z1], index) => {
      const [x2, z2] = points[(index + 1) % points.length]
      if ((z1 > z) !== (z2 > z)) cuts.push(x1 + (x2 - x1) * (z - z1) / (z2 - z1))
    })
    cuts.sort((a, b) => a - b)
    for (let j = 1; j < cuts.length; j += 2) {
      const value = (cuts[j] - cuts[j - 1]) * (1 - Math.abs(i) * .07)
      if (value <= score) continue
      best = [(cuts[j - 1] + cuts[j]) / 2, z]
      score = value
    }
  }
  return best
}

/** 屏幕空间命中测试，缩放不改变拾取半径。顶点优先于边。 */
export function hitTest(points: Point[], [x, z]: Point, closed: boolean): { index: number; projection?: Point } | undefined {
  let index = -1, distance = 10
  points.forEach(([px, pz], i) => {
    const d = Math.hypot(px - x, pz - z)
    if (d < distance) { distance = d; index = i }
  })
  if (index >= 0) return { index }
  let edge: { index: number; projection: Point } | undefined
  distance = 6
  for (let i = 1; i < points.length + (closed && points.length > 2 ? 1 : 0); i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i % points.length]
    const dx = bx - ax, dz = bz - az
    const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)
    if (!(t > 0 && t < 1)) continue
    const px = ax + t * dx, pz = az + t * dz
    const d = Math.hypot(px - x, pz - z)
    if (d < distance) { distance = d; edge = { index: i, projection: [px, pz] } }
  }
  return edge
}
