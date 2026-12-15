import { Box3, Matrix4, Ray, Vector3, type BufferGeometry, type Intersection, type Mesh, type Raycaster } from 'three'

// 合批后同一航区的三角形连续。先检查各块的包围盒，只有光标下的少数航区需要逐面拾取。
function cellRanges(geometry: BufferGeometry) {
  const { position, aCell } = geometry.attributes
  const ranges = []
  const p = new Vector3()
  for (let start = 0; start < position.count;) {
    const bounds = new Box3()
    const id = aCell.getX(start)
    let end = start
    while (end < position.count && aCell.getX(end) === id) {
      bounds.expandByPoint(p.fromBufferAttribute(position, end++))
    }
    ranges.push({ start, end, bounds })
    start = end
  }
  return ranges
}

const cache = new WeakMap<BufferGeometry, ReturnType<typeof cellRanges>>()
const inverse = new Matrix4(), ray = new Ray()
const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3()

/** 与深度预写一致，只返回朝向镜头的最近表面。 */
export function districtRaycast(this: Mesh, caster: Raycaster, hits: Intersection[]) {
  const geometry = this.geometry
  ray.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert())
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  if (!ray.intersectsBox(geometry.boundingBox!)) return
  let ranges = cache.get(geometry)
  if (!ranges) {
    ranges = cellRanges(geometry)
    cache.set(geometry, ranges)
  }
  const position = geometry.attributes.position
  const point = new Vector3()
  let distance = Infinity, faceIndex = -1
  for (const { start, end, bounds } of ranges) {
    if (!ray.intersectsBox(bounds)) continue
    for (let i = start; i < end; i += 3) {
      a.fromBufferAttribute(position, i)
      b.fromBufferAttribute(position, i + 1)
      c.fromBufferAttribute(position, i + 2)
      if (!ray.intersectTriangle(a, b, c, true, hit)) continue
      hit.applyMatrix4(this.matrixWorld)
      const d = hit.distanceTo(caster.ray.origin)
      if (d >= distance || d < caster.near || d > caster.far) continue
      distance = d
      faceIndex = i / 3
      point.copy(hit)
    }
  }
  if (faceIndex >= 0) hits.push({ object: this, point, distance, faceIndex })
}
