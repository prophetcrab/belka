import { Ray, Vector3 } from 'three'
import type { DistrictLens } from '../administration/districtCamera.ts'
import type { SpacePoint, WorldPosition } from '../../types/map.ts'

type Model = DistrictLens['model']
export type Chord = { front: Vector3; back: Vector3 }

// 有些面由多个三角形组成。同一交点只计一次，按进出配对，避开凹形航区的外部空隙。
function intersect(model: Model, ray: Ray, start = 0): Chord | undefined {
  const hit = new Vector3()
  const distances: number[] = []
  for (const { a, b, c } of model.triangles) {
    if (ray.intersectTriangle(a, b, c, false, hit)) distances.push(ray.origin.distanceTo(hit))
  }
  distances.sort((a, b) => a - b)
  const cuts = distances.filter((d, i) => i === 0 || d - distances[i - 1] > 1e-7)
  for (let i = 1; i < cuts.length; i += 2) {
    const near = Math.max(cuts[i - 1], start)
    if (cuts[i] - near > 1e-6) return { front: ray.at(near, new Vector3()), back: ray.at(cuts[i], new Vector3()) }
  }
}

// 与行政地图线框共用正交、透视及两者之间的过渡投影。
export function pickChord(lens: DistrictLens, x: number, y: number) {
  const { model, extent, rotation, interior, distance } = lens
  const u = (x - lens.x) / extent, v = (lens.y - y) / extent
  const z = model.radius * 1.1
  const depth = model.radius * (1 - interior) + (distance - z) * interior
  const inv = rotation.clone().transpose()
  const eye = new Vector3(u * depth, v * depth, z).applyMatrix4(inv).add(model.center)
  const direction = new Vector3(u * interior, v * interior, -1).applyMatrix4(inv)
  const start = interior > 0 ? (model.radius * .025 - depth) * direction.length() / interior : 0
  return intersect(model, new Ray(eye, direction.normalize()), start)
}

export function onChord(chord: Chord, depth: number): SpacePoint {
  const p = chord.front.clone().lerp(chord.back, Math.min(.98, Math.max(.02, depth)))
  return [p.x, p.y, p.z]
}

export function worldPoint(model: Model, position: WorldPosition): SpacePoint {
  if (position.length === 3) return position
  // 旧记录只提供了 XZ，显示在对应竖直截线的中点，不改写旧数据。
  const [x, z] = position
  const ray = new Ray(new Vector3(x, model.center.y + 2 * model.radius, z), new Vector3(0, -1, 0))
  const chord = intersect(model, ray)
  return chord ? onChord(chord, .5) : [x, model.center.y, z]
}

export function projectWorld(lens: DistrictLens, point: SpacePoint) {
  const { model, extent, rotation, interior, distance } = lens
  const p = new Vector3(...point).sub(model.center).applyMatrix4(rotation)
  const depth = model.radius * (1 - interior) + (distance - p.z) * interior
  if (depth < model.radius * .025) return null
  return { left: lens.x + p.x * extent / depth, top: lens.y - p.y * extent / depth }
}

// 新建时优先靠近画面中心，并给已有的标记和名称留出距离。
export function suggestedChord(lens: DistrictLens, points: (SpacePoint | null)[]) {
  const pins = points.flatMap(p => p ? projectWorld(lens, p) ?? [] : [])
  const x = Math.min(lens.width * .8, Math.max(lens.width * .2, lens.x))
  const y = Math.min(lens.height * .75, Math.max(lens.height * .25, lens.y))
  for (let i = 0; i < 36; i++) {
    const r = Math.sqrt(i) * Math.min(65, lens.focal * .25)
    const left = x + Math.cos(i * 2.4) * r, top = y + Math.sin(i * 2.4) * r
    if (left < 28 || left > lens.width - 28 || top < 36 || top > lens.height - 72) continue
    if (pins.some(pin => Math.abs(pin.left - left) < 78 && Math.abs(pin.top - top) < 54)) continue
    const chord = pickChord(lens, left, top)
    if (chord) return chord
  }
}
