import { Box3, Ray, Triangle, Vector3, type Matrix4 } from 'three'
import type { WorldPosition, WorldRecord } from '../../types/map.ts'
import { LIGHT_YEARS_PER_UNIT } from '../../galaxy/starField.ts'
import { surface, type District } from '../../galaxy/wangting/partition.ts'

type Face = { vertices: number[]; normal: number[] }
type Edge = { a: number; b: number; left: number; right: number }
export type DistrictSpace = {
  site: number[]
  points: number[][]
  faces: Face[]
  edges: Edge[]
  volume: number
}

// 在分区线程内把闭合曲面编成顶点索引，保留每条棱两边的面，供旋转时区分远近。
export function districtSpace(cell: District): DistrictSpace {
  const points: number[][] = []
  const lookup = new Map<string, number>()
  const edges: Edge[] = []
  const pending = new Map<string, Edge>()
  const normal = new Vector3()
  const shell = surface(cell)
  const faces = shell.map(({ vertices }) => {
    const indices = vertices.map(p => {
      const key = p.toArray().map(n => Math.round(n * 1e7)).join(',')
      let i = lookup.get(key)
      if (i === undefined) {
        i = points.push(p.toArray()) - 1
        lookup.set(key, i)
      }
      return i
    })
    Triangle.getNormal(vertices[0], vertices[1], vertices[2], normal)
    return { vertices: indices, normal: normal.toArray() }
  })
  const crease = Math.cos(3 * Math.PI / 180)
  faces.forEach(({ vertices }, i) => {
    let a = vertices[vertices.length - 1]
    for (const b of vertices) {
      const key = a < b ? a + '/' + b : b + '/' + a
      const edge = pending.get(key)
      if (!edge) {
        pending.set(key, { a, b, left: i, right: -1 })
      } else {
        pending.delete(key)
        const j = edge.left
        // 上下表面的采样三角网与相邻棱柱的共面拼缝不属于行政界线。
        const skin = !!shell[i].skin, otherSkin = !!shell[j].skin
        const dot = normal.fromArray(faces[i].normal).dot(new Vector3().fromArray(faces[j].normal))
        if (skin !== otherSkin || (!skin && dot < crease)) edges.push({ ...edge, right: i })
      }
      a = b
    }
  })
  return { site: cell.point.toArray(), points, faces, edges, volume: cell.volume }
}

// 多面体的最远两点一定可以取在顶点上。使用完整外壳，包含线框省略的上下表面顶点。
export function measureSpace({ points, volume }: Pick<DistrictSpace, 'points' | 'volume'>) {
  let maxSquared = 0
  for (let i = 0; i < points.length; i++) {
    const [x, y, z] = points[i]
    for (let j = 0; j < i; j++) {
      const p = points[j]
      const squared = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2
      maxSquared = Math.max(maxSquared, squared)
    }
  }
  return {
    cubicLightYears: volume * LIGHT_YEARS_PER_UNIT ** 3,
    spanLightYears: Math.sqrt(maxSquared) * LIGHT_YEARS_PER_UNIT,
  }
}

// 仅用面计算视点到边界的距离。凹形航区的包围盒中心可能在外部，此时使用内部生成点。
export function prepareSpace(space: DistrictSpace) {
  const points = space.points.map(p => new Vector3().fromArray(p))
  const center = new Box3().setFromPoints(points).getCenter(new Vector3())
  const triangles = space.faces.flatMap(({ vertices: ids }) =>
    ids.slice(2).map((c, i) => new Triangle(points[ids[0]], points[ids[i + 1]], points[c])))
  const ray = new Ray(center, new Vector3(.137, .531, 1).normalize())
  const hit = new Vector3()
  if (triangles.filter(t => ray.intersectTriangle(t.a, t.b, t.c, false, hit)).length % 2 === 0) {
    center.fromArray(space.site)
  }
  const radius = Math.max(...points.map(p => p.distanceTo(center)))
  function edgeDistance(direction: Vector3) {
    ray.direction.copy(direction)
    let distance = Infinity
    for (const { a, b, c } of triangles) {
      if (ray.intersectTriangle(a, b, c, false, hit)) distance = Math.min(distance, hit.distanceTo(center))
    }
    return distance
  }
  return { center, triangles, points: points.map(p => p.clone().sub(center)), radius, edgeDistance }
}

// 从外部正交视图推进到边界内侧的透视视图，镜头朝向航区内部。
export function wireframe(space: DistrictSpace, model: ReturnType<typeof prepareSpace>, rotation: Matrix4,
  extent: number, interior: number) {
  const direction = new Vector3(0, 0, 1).applyMatrix4(rotation.clone().transpose())
  const distance = model.edgeDistance(direction) * .96
  const points = model.points.map(p => p.clone().applyMatrix4(rotation))
  const depth = (z: number) => model.radius * (1 - interior) + (distance - z) * interior
  const near = model.radius * .025
  const project = (p: Vector3) => {
    const k = extent / Math.max(near, depth(p.z))
    return (p.x * k).toFixed(2) + ',' + (-p.y * k).toFixed(2)
  }
  const paths = ['', '', '', '']
  for (const edge of space.edges) {
    let a = points[edge.a], b = points[edge.b]
    const da = depth(a.z), db = depth(b.z)
    // 仅保留近裁面前方的线段，避免身后的棱翻转或穿过画面。
    if (da < near && db < near) continue
    if (da < near) a = a.clone().lerp(b, (near - da) / (db - da))
    if (db < near) b = b.clone().lerp(a, (near - db) / (da - db))
    const level = Math.max(0, Math.min(3, Math.floor(2 + (a.z + b.z) / model.radius)))
    paths[level] += 'M' + project(a) + 'L' + project(b)
  }
  return { paths, distance, scale: extent / depth(0) }
}

// 与地图编辑器使用相同的归属键。原点是有效位置，未放置的世界没有坐标。
export function placedWorlds(records: WorldRecord[], regionId: string, district: string) {
  return records.filter((w): w is WorldRecord & { position: WorldPosition } =>
    w.region_id === regionId && (w.owner_name || w.district_name) === district &&
    !!w.position && [2, 3].includes(w.position.length) && w.position.every(Number.isFinite))
}

export function districtWorlds(records: WorldRecord[], regionId: string, district: string) {
  return placedWorlds(records, regionId, district).map(({ name, position }) =>
    position.length === 3
      ? { name, x: position[0], y: position[1], z: position[2] }
      : { name, x: position[0], z: position[1] })
}
