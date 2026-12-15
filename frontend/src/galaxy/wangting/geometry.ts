import * as T from 'three'
import { DISTRICT_GAP } from '../../data/districts.ts'
import { randomStream } from '../starField.ts'
import { surface, type District } from './partition.ts'

const palette = ['#306cb1', '#235787', '#2f90ad', '#4179ad', '#20788a', '#255d9e', '#4a5ca0', '#377ca1', '#404880']
const gold = new T.Color('#ffb24a')

function geometry(positions: number[], colors: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

// 只从侧壁和剖面提取棱，避免把上下表面的采样三角网画成航区边界。
function cellShape(cell: District, ceiling: number) {
  const triangles: T.Vector3[] = [], walls: number[] = []
  const faceTypes: number[] = []
  let min = Infinity, max = -Infinity
  for (const { vertices, skin, side } of surface(cell, ceiling)) {
    for (const p of vertices) {
      min = Math.min(min, p.y)
      max = Math.max(max, p.y)
    }
    for (let j = 2; j < vertices.length; j++) {
      const a = vertices[0], b = vertices[j - 1], c = vertices[j]
      triangles.push(a, b, c)
      faceTypes.push(skin ? 0 : side ? 1 : 2)
      if (!skin) walls.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    }
  }
  const part = new T.BufferGeometry()
  part.setAttribute('position', new T.Float32BufferAttribute(walls, 3))
  const wire = new T.EdgesGeometry(part, 3)
  const lines = wire.getAttribute('position').array
  part.dispose()
  wire.dispose()
  return { triangles, lines, min, max, faceTypes }
}

// 切面移动时，仅重建与该平面相交的航区。新划分替换旧航区后缓存随之释放。
const shapes = new WeakMap<District, ReturnType<typeof cellShape>>()
function sliceShape(cell: District, ceiling: number) {
  let full = shapes.get(cell)
  if (!full) {
    full = cellShape(cell, Infinity)
    shapes.set(cell, full)
  }
  if (ceiling <= full.min) return null
  return ceiling >= full.max ? full : cellShape(cell, ceiling)
}

// 所有航区合成一组面和一组棱。三角形索引用于拾取，不给每个航区挂独立的事件。
export function buildDistrictGeometry(cells: District[], active: number, single: boolean, ceiling: number, gap = DISTRICT_GAP) {
  const faces: number[] = [], colors: number[] = [], ids: number[] = []
  const faceTypes: number[] = []
  const lines: number[] = [], tints: number[] = []
  const outline: number[] = []
  const focus = new T.Box3()
  const random = randomStream(112)
  const p = new T.Vector3(), offset = new T.Vector3()
  const spacing = single ? 0 : gap
  for (const [i, cell] of cells.entries()) {
    if (single && active !== i) continue
    const hue = palette[Math.floor(random() * palette.length)]
    const shape = sliceShape(cell, single ? Infinity : ceiling)
    if (!shape) continue
    const color = active === i ? gold : new T.Color(hue)
    const stroke = active === i ? new T.Color('#ffecae') : color.clone().lerp(new T.Color('#a7dfff'), 0.60)
    // 间距较大时沿竖轴拆开各层。剖切和计量始终用原始坐标。
    offset.copy(cell.point).multiplyScalar(spacing)
    offset.y += Math.min(0, ceiling - cell.point.y) * spacing
    offset.y += cell.point.y * Math.max(0, spacing - 0.15) * 4
    for (let j = 0; j < shape.triangles.length; j++) {
      const point = shape.triangles[j]
      p.copy(point).multiplyScalar(1 - spacing).add(offset)
      if (active === i) focus.expandByPoint(p)
      faces.push(p.x, p.y, p.z)
      faceTypes.push(shape.faceTypes[Math.floor(j / 3)])
      const light = single || active === i ? 1 : 0.98 + point.y * 1.35
      colors.push(color.r * light, color.g * light, color.b * light)
      if (j % 3 === 0) ids.push(i)
    }
    for (let j = 0; j < shape.lines.length; j += 3) {
      p.fromArray(shape.lines, j).multiplyScalar(1 - spacing).add(offset)
      lines.push(p.x, p.y, p.z)
      if (i === active && !single) outline.push(p.x, p.y, p.z)
      tints.push(stroke.r, stroke.g, stroke.b)
    }
  }
  const mesh = geometry(faces, colors)
  mesh.setAttribute('aFace', new T.Uint8BufferAttribute(faceTypes, 1))
  mesh.computeVertexNormals()
  return { mesh, wire: geometry(lines, tints), ids, focus, outline }
}
