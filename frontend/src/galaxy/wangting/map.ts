import { districtCount } from '../../data/districts.ts'
import { BufferAttribute } from 'three'
import { partition, type District } from './partition.ts'
import { buildDistrictGeometry } from './geometry.ts'

function buildMap(cells: District[], ceiling: number) {
  const { mesh, wire, ids } = buildDistrictGeometry(cells, -1, false, ceiling)
  const cellIds = new Uint16Array(ids.length * 3)
  ids.forEach((id, i) => cellIds.fill(id, i * 3, i * 3 + 3))
  mesh.setAttribute('aCell', new BufferAttribute(cellIds, 1))
  // 编辑器将光照烘进顶点色，压暗侧壁。
  const normals = mesh.getAttribute('normal')
  const colors = mesh.getAttribute('color')
  for (let i = 0; i < colors.count; i++) {
    const light = 0.36 + Math.abs(normals.getY(i)) * 0.83 - normals.getX(i) * 0.21 + normals.getZ(i) * 0.13
    colors.setXYZ(i, colors.getX(i) * light, colors.getY(i) * light, colors.getZ(i) * light)
  }
  return { cells, mesh, wire, ids }
}

// 编辑器只缓存当前星区。每次切换剖面或选择航区时复用同一批空间块。
type MapGeometry = ReturnType<typeof buildMap>
let recent: { key: string; cells: District[]; full?: MapGeometry; section?: MapGeometry } | undefined
function currentPartition(regionId: string, outline: number[][]) {
  const key = regionId + JSON.stringify(outline)
  if (recent?.key !== key) {
    const { cells } = partition(outline, districtCount(regionId))
    recent = { key, cells }
  }
  return recent
}

export function districtMap(regionId: string, outline: number[][], section = false) {
  const model = currentPartition(regionId, outline)
  const view = section ? 'section' : 'full'
  return model[view] ??= buildMap(model.cells, section ? 0 : Infinity)
}
