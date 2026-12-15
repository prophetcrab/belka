import { partition } from '../../galaxy/wangting/partition.ts'
import { bounds, type Point, type Cell } from './mapGeometry.ts'
import { districtSpace, type DistrictSpace } from './districtSpace.ts'

export type PlannedCell = Cell & { space: DistrictSpace }

// 保留垂直平分线靠近当前生成点的一侧。
function bisect(polygon: number[][], a: Point, b: Point) {
  const nx = b.x - a.x, ny = b.y - a.y
  const offset = ((a.x + b.x) * nx + (a.y + b.y) * ny) / 2
  const distance = (p: number[]) => p[0] * nx + p[1] * ny - offset
  if (polygon.every(p => distance(p) <= 0)) return polygon
  const clipped: number[][] = []
  let prev = polygon[polygon.length - 1], d = distance(prev)
  for (const next of polygon) {
    const e = distance(next)
    if ((d < 0 && e > 0) || (d > 0 && e < 0)) {
      const t = d / (d - e)
      clipped.push([prev[0] + (next[0] - prev[0]) * t, prev[1] + (next[1] - prev[1]) * t])
    }
    if (e <= 0) clipped.push(next)
    prev = next
    d = e
  }
  return clipped
}

/** 用三维航区的 XZ 生成点重建二维 Voronoi 图，数组下标即 cell_index。
 *  最终由 SVG 按星区的真实轮廓裁剪，避免在凹形边缘产生多余连线。 */
export function districtPlan(outline: number[][], count: number): PlannedCell[] {
  const { left, top, right, bottom } = bounds(outline)
  const rectangle = [[left, top], [right, top], [right, bottom], [left, bottom]]
  const { cells } = partition(outline, count)
  const sites = cells.map(({ point }) => ({ x: point.x, y: point.z }))
  return sites.map((site, i) => {
    let polygon = rectangle
    for (const other of sites) {
      if (site !== other) polygon = bisect(polygon, site, other)
    }
    return { ...site, polygon, space: districtSpace(cells[i]) }
  })
}
