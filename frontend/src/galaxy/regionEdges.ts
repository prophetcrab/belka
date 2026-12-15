import { Color, Vector3 } from 'three'

export interface RegionOutline {
  id: string
  color: string
  vertices: number[][]
}

/** 基于当前地图数据合并两个方向的同一条边。立体航区或正在编辑的轮廓接管整段共边。 */
export function regionEdges(regions: RegionOutline[], omit?: string | ReadonlySet<string>) {
  const edges = new Map<string, { a: string; b: string; color: Color; hidden: boolean }>()
  const nodes = new Map<string, { p: Vector3; color: Color; count: number; hidden: boolean }>()
  for (const { id, color, vertices } of regions) {
    if (!vertices.length) continue
    const hidden = typeof omit === 'string' ? id === omit : !!omit?.has(id)
    const tint = new Color(color)
    for (let i = 0; i < vertices.length; i++) {
      const [x, z] = vertices[i]
      const a = vertices[i].join(','), b = vertices[(i + 1) % vertices.length].join(',')
      const node = nodes.get(a)
      if (node) {
        node.color.add(tint)
        node.count++
        node.hidden ||= hidden
      } else {
        nodes.set(a, { p: new Vector3(x, 0, z), color: tint.clone(), count: 1, hidden })
      }
      if (a === b || (vertices.length === 2 && i === 1)) continue
      const key = a < b ? a + '/' + b : b + '/' + a
      const edge = edges.get(key)
      if (edge) {
        edge.color.lerp(tint, .5)
        edge.hidden ||= hidden
      } else {
        edges.set(key, { a, b, color: tint.clone(), hidden })
      }
    }
  }
  const points: Vector3[] = [], colors: Color[] = []
  const markers: number[] = [], tints: number[] = []
  for (const { a, b, color, hidden } of edges.values()) {
    if (hidden) continue
    points.push(nodes.get(a)!.p, nodes.get(b)!.p)
    colors.push(color, color)
  }
  for (const { p, color, count, hidden } of nodes.values()) {
    if (hidden) continue
    markers.push(p.x, p.y, p.z)
    tints.push(...color.multiplyScalar(1 / count).toArray())
  }
  return { points, colors, positions: new Float32Array(markers), tints: new Float32Array(tints) }
}
