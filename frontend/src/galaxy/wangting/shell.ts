import { BufferAttribute, BufferGeometry, Triangle, Vector3 } from 'three'
import { DISTRICT_GAP } from '../../data/districts.ts'
import { surface, type District } from './partition.ts'

type Edge = { start: number; opposite: number; cell: number; type: number; normal: Vector3 }
const crease = Math.cos(3 * Math.PI / 180)

const cache = new WeakMap<District[], { gap: number; geometry: BufferGeometry }>()

/** 留缝时每块航区都需要闭合。仅在无缝拼接时剔除不可见的内部共面。 */
export function districtShell(cells: District[], gap = DISTRICT_GAP) {
  const cached = cache.get(cells)
  if (cached?.gap === gap) return cached.geometry
  const faces = cells.map(cell => {
    const all = surface(cell)
    return gap > 0 ? all : all.filter(face => face.skin || face.side)
  })
  // 内壁三角形较多，直接写入可转移的缓冲区，单个星区仍然合批绘制。
  let count = 0
  for (const group of faces) for (const face of group) count += (face.vertices.length - 2) * 3
  const xyz = new Float32Array(count * 3)
  const ids = new Uint16Array(count)
  const faceTypes = new Uint8Array(count)
  const edges = new Int8Array(count * 3).fill(1)
  const normals = new Float32Array(count * 3)
  let cursor = 0
  const inset = new Vector3()
  const pending = new Map<string, Edge>()
  const key = (v: Vector3) => Math.round(v.x * 1e7) + ',' + Math.round(v.y * 1e7) + ',' + Math.round(v.z * 1e7)

  // 三个分量分别为到对应棱的重心坐标。常量 1 隐藏拼缝，负号标记星区轮廓。
  function mark({ start, opposite }: Edge, rim: boolean) {
    for (let i = 0; i < 3; i++) {
      edges[start + 3 * i + opposite] = i === opposite ? (rim ? -1 : 1) : 0
    }
  }
  function pair(a: string, b: string, edge: Edge) {
    const id = a < b ? a + '/' + b : b + '/' + a
    const neighbor = pending.get(id)
    if (!neighbor) {
      pending.set(id, edge)
      return
    }
    pending.delete(id)
    // 不描画顶面采样三角网；侧壁仅保留真实折角，排除共面切片的接缝。
    const rim = neighbor.type + edge.type === 1
    const corner = edge.type !== 0 && edge.normal.dot(neighbor.normal) < crease
    if (neighbor.type !== edge.type || neighbor.cell !== edge.cell || corner) {
      mark(neighbor, rim)
      mark(edge, rim)
    }
  }

  for (const [cell, district] of cells.entries()) {
    // 留缝后同一条原始棱可能关联多个不同航区，必须在各自的闭合表面内配对。
    if (gap > 0) pending.clear()
    for (const { vertices, skin, side = false } of faces[cell]) {
      const keys = vertices.map(key)
      const type = skin ? 0 : side ? 1 : 2
      const normal = Triangle.getNormal(vertices[0], vertices[1], vertices[2], new Vector3())
      for (let j = 2; j < vertices.length; j++) {
        const start = cursor * 3
        for (const p of [vertices[0], vertices[j - 1], vertices[j]]) {
          inset.copy(p).lerp(district.point, gap).toArray(xyz, cursor * 3)
          normal.toArray(normals, cursor * 3)
          faceTypes[cursor] = type
          ids[cursor++] = cell
        }
        pair(keys[j - 1], keys[j], { start, opposite: 0, cell, type, normal })
        if (j === vertices.length - 1) pair(keys[j], keys[0], { start, opposite: 1, cell, type, normal })
        if (j === 2) pair(keys[0], keys[1], { start, opposite: 2, cell, type, normal })
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(xyz, 3))
  geometry.setAttribute('aCell', new BufferAttribute(ids, 1))
  geometry.setAttribute('aFace', new BufferAttribute(faceTypes, 1))
  geometry.setAttribute('aEdge', new BufferAttribute(edges, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
  geometry.computeBoundingBox()
  cache.set(cells, { gap, geometry })
  return geometry
}
