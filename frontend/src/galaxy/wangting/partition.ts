import { ShapeUtils, Vector2, Vector3 } from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { LIGHT_YEARS_PER_UNIT, randomStream } from '../starField.ts'

const EPS = 1e-9
const UP = new Vector3(0, 1, 0)
type Face = { vertices: Vector3[]; seam?: string; skin?: boolean; side?: boolean }
type Solid = Face[]
export type District = { point: Vector3; parts: Solid[]; volume: number }

// 星区自身的形态保持固定。上下界随盘面一起弯曲，局部厚度分别变化。
const relief = new SimplexNoise({ random: randomStream(230) })
function column({ x, y: z }: Vector2) {
  const scale = 2 * (1750 / LIGHT_YEARS_PER_UNIT + Math.hypot(x, z) * 0.007)
  const warp = 0.21 * relief.noise(x * 0.46, z * 0.52)
  const extent = (phase: number) => 1 + 0.38 * relief.noise(x * 0.75 + phase, z * 0.57)
    + 0.17 * relief.noise(x * 1.58, z * 1.4 + phase)
  return {
    top: new Vector3(x, scale * (warp + extent(11)), z),
    bottom: new Vector3(x, scale * (warp - extent(29)), z),
  }
}

// 优先翻转过长的对角线以减少细长三角形；仍过长时两侧一起细分，共享同一个中点。
function refine(points: Vector2[]) {
  const faces = ShapeUtils.triangulateShape(points, [])
  while (true) {
    let longest = 0.3 ** 2, a = -1, b = -1
    for (const face of faces) for (let j = 0; j < 3; j++) {
      const u = face[j], v = face[(j + 1) % 3]
      const length = points[u].distanceToSquared(points[v])
      if (length > longest) { longest = length; a = u; b = v }
    }
    if (a === -1) return faces
    const adjacent = faces.filter(f => f.includes(a) && f.includes(b))
    const opposite = adjacent.map(f => f.find(i => i !== a && i !== b)!)
    if (adjacent.length === 2) {
      const [c, d] = opposite
      const side = (i: number) => ShapeUtils.area([points[c], points[d], points[i]])
      if (points[c].distanceToSquared(points[d]) < longest - EPS && side(a) * side(b) < -EPS * EPS) {
        adjacent[0].splice(0, 3, a, c, d)
        adjacent[1].splice(0, 3, b, c, d)
        continue
      }
    }
    const m = points.push(points[a].clone().lerp(points[b], 0.5)) - 1
    adjacent.forEach((f, i) => {
      f.splice(0, 3, a, m, opposite[i])
      faces.push([m, b, opposite[i]])
    })
  }
}

function triangulate(outline: number[][]) {
  const points = outline.map(([x, z]) => new Vector2(x, z))
  const faces = refine(points)
  const columns = points.map(column)
  const walls = new Map<string, Face>()
  return faces.map(indices => {
    // 从 +Y 看，顶面按逆时针排列。
    const signedArea = ShapeUtils.area(indices.map(i => points[i]))
    if (signedArea > 0) indices.reverse()
    const top = indices.map(i => columns[i].top)
    const bottom = indices.map(i => columns[i].bottom)
    const solid: Solid = [{ vertices: top, skin: true }, { vertices: [...bottom].reverse(), skin: true }]
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      const lo = Math.min(indices[i], indices[j]), hi = Math.max(indices[i], indices[j])
      const key = lo + '/' + hi
      const wall: Face = { vertices: [top[j], top[i], bottom[i], bottom[j]], side: true }
      const neighbor = walls.get(key)
      if (neighbor) wall.seam = neighbor.seam = key
      else walls.set(key, wall)
      solid.push(wall)
    }
    const area = Math.abs(signedArea)
    const depth = top.map((p, i) => p.y - bottom[i].y)
    const volume = area * (depth[0] + depth[1] + depth[2]) / 3
    return { solid, top, bottom, depth, area, volume }
  }).filter(t => t.area > EPS)
}

// 保留 n·p <= offset 一侧。新截面沿外法线定向，便于合并后按有向四面体计算体积。
function clip(solid: Solid, n: Vector3, offset: number): Solid {
  let min = Infinity, max = -Infinity
  for (const face of solid) for (const p of face.vertices) {
    const d = n.dot(p) - offset
    min = Math.min(min, d)
    max = Math.max(max, d)
  }
  if (max <= EPS) return solid
  if (min >= -EPS) return []
  const cut: Vector3[] = [], result: Solid = []
  const add = (p: Vector3) => {
    if (!cut.some(q => p.distanceToSquared(q) < EPS * EPS)) cut.push(p)
  }
  for (const { vertices: loop, seam, skin, side } of solid) {
    const vertices: Vector3[] = []
    let a = loop[loop.length - 1], da = n.dot(a) - offset
    for (const b of loop) {
      const db = n.dot(b) - offset
      if ((da > EPS && db < -EPS) || (da < -EPS && db > EPS)) {
        const p = a.clone().lerp(b, da / (da - db))
        vertices.push(p)
        add(p)
      }
      if (db <= EPS) vertices.push(b)
      if (Math.abs(db) <= EPS) add(b)
      a = b
      da = db
    }
    if (vertices.length >= 3) result.push({ vertices, seam, skin, side })
  }
  if (cut.length >= 3) {
    const center = cut.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(cut.length)
    const u = cut[0].clone().sub(center).normalize()
    const v = n.clone().cross(u).normalize()
    const angle = (p: Vector3) => Math.atan2(v.dot(p) - v.dot(center), u.dot(p) - u.dot(center))
    cut.sort((a, b) => angle(a) - angle(b))
    result.push({ vertices: cut })
  }
  return result
}

/** 只返回真实边界与剖面，省去三角剖分时相邻棱柱间的拼缝。 */
export function surface(cell: District, ceiling = Infinity) {
  return cell.parts.flatMap(part => clip(part, UP, ceiling)).filter(f => !f.seam)
}

function volumeOf(solid: Solid, origin: Vector3) {
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  let total = 0
  for (const { vertices } of solid) {
    a.subVectors(vertices[0], origin)
    for (let j = 2; j < vertices.length; j++) {
      b.subVectors(vertices[j - 1], origin)
      c.subVectors(vertices[j], origin)
      total += a.dot(b.cross(c)) / 6
    }
  }
  return total
}

type Prism = ReturnType<typeof triangulate>[number]

function sitesFor(prisms: Prism[], volume: number, count: number, random: () => number) {
  function sample() {
    let remaining = random() * volume
    const { bottom, depth } = prisms.find(p => (remaining -= p.volume) <= 0) ?? prisms[prisms.length - 1]
    const [a, b, c] = bottom
    // 体积加权选棱柱，按局部厚度拒绝采样，保证其内部均匀。
    const point = new Vector3()
    let thickness: number
    do {
      const s = Math.sqrt(random()), t = random()
      const u = 1 - s, v = s * t, w = s * (1 - t)
      point.copy(a).multiplyScalar(u).addScaledVector(b, v).addScaledVector(c, w)
      thickness = u * depth[0] + v * depth[1] + w * depth[2]
    } while (random() * Math.max(...depth) > thickness)
    point.y += random() * thickness
    return point
  }
  // 所有生成点都取自三维空间。最佳候选采样避免随机点过密产生大量碎块。
  const sites = [sample()]
  while (sites.length < count) {
    let best = sample(), score = -1
    for (let i = 0; i < 12; i++) {
      const p = i === 0 ? best : sample()
      let nearest = Infinity
      for (const site of sites) {
        nearest = Math.min(nearest, p.distanceToSquared(site))
        if (nearest <= score) break
      }
      if (nearest > score) { best = p; score = nearest }
    }
    sites.push(best)
  }
  return sites
}

function splitPrism({ solid, top, bottom }: Prism, cells: District[]) {
  const corners = [...top, ...bottom]
  const center = corners.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(6)
  // 距离平方之差是仿射函数。若六个顶点都更靠近同一竞争点，该点在此棱柱内不可能胜出。
  const nearest = [center, ...corners].map(p => cells.reduce((a, b) =>
    p.distanceToSquared(a.point) < p.distanceToSquared(b.point) ? a : b))
  const candidates = cells.filter(cell => !nearest.some(other =>
    other !== cell && corners.every(p => p.distanceToSquared(other.point) < p.distanceToSquared(cell.point))))
  candidates.sort((a, b) => center.distanceToSquared(a.point) - center.distanceToSquared(b.point))
  const normal = new Vector3()
  for (const cell of candidates) {
    let part = solid
    for (const other of candidates) {
      if (other === cell) continue
      normal.subVectors(other.point, cell.point)
      const offset = (other.point.lengthSq() - cell.point.lengthSq()) * 0.5
      part = clip(part, normal, offset)
      if (!part.length) break
    }
    if (!part.length) continue
    cell.parts.push(part)
    cell.volume += volumeOf(part, cell.point)
  }
}

// 凹边界可能从同一 Voronoi 单元切下孤岛。只有通过公共面连成一片的航区才能采用。
function connected({ parts, volume }: District) {
  if (volume <= EPS) return false
  const reached = new Set([0])
  for (const i of reached) {
    for (const { seam } of parts[i]) {
      if (!seam) continue
      parts.forEach((part, j) => {
        if (part.some(f => f.seam === seam)) reached.add(j)
      })
    }
  }
  return reached.size === parts.length
}

function regionSolid(outline: number[][]) {
  const prisms = triangulate(outline)
  const volume = prisms.reduce((sum, p) => sum + p.volume, 0)
  return { prisms, volume }
}

// 概览直接测量分割前的星区。航区之间的公共面不会改变总体积或最远点。
export function regionEnvelope(outline: number[][]) {
  const { prisms, volume } = regionSolid(outline)
  const vertices = new Set(prisms.flatMap(p => [...p.top, ...p.bottom]))
  return { volume, points: Array.from(vertices, p => p.toArray()) }
}

// 正式地图使用各星区的航区数作固定种子。独立预览可另传种子重新分割。
export function partition(outline: number[][], count: number, seed = count) {
  const { prisms, volume } = regionSolid(outline)
  if (!prisms.length || !Number.isInteger(count) || count <= 0)
    throw Error('星区轮廓或航区数量无效')
  const area = prisms.reduce((sum, p) => sum + p.area, 0)
  const minY = Math.min(...prisms.flatMap(p => p.bottom.map(v => v.y)))
  const maxY = Math.max(...prisms.flatMap(p => p.top.map(v => v.y)))
  const random = randomStream(seed)
  for (let attempt = 0; attempt < 12; attempt++) {
    const cells: District[] = sitesFor(prisms, volume, count, random)
      .map(point => ({ point, parts: [], volume: 0 }))
    for (const prism of prisms) splitPrism(prism, cells)
    const total = cells.reduce((sum, c) => sum + c.volume, 0)
    if (Math.abs(volume - total) < EPS && cells.every(connected)) return { cells, area, volume, minY, maxY }
  }
  throw Error('无法生成连通的航区，请检查星区边界')
}
