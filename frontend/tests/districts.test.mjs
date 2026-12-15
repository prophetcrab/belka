import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Raycaster, ShapeUtils, Vector2, Vector3 } from 'three'
import { STAR_REGIONS } from '../src/data/starRegions.ts'
import { districtCount } from '../src/data/districts.ts'
import { partition, surface } from '../src/galaxy/wangting/partition.ts'
import { districtMap } from '../src/galaxy/wangting/map.ts'
import { buildDistrictGeometry } from '../src/galaxy/wangting/geometry.ts'
import { districtShell } from '../src/galaxy/wangting/shell.ts'

const counts = {
  wangting: 357, panshi: 247, yinhang: 544, xuanwo: 102,
  bianjing: 155, yunxiao: 302, andong: 206, shaowei: 124,
}

test('八个星区共有 2037 块，其他自建星区保留平面模式', () => {
  assert.equal(STAR_REGIONS.reduce((sum, r) => sum + districtCount(r.id), 0), 2037)
  assert.equal(districtCount('other'), 0)
})

test('首页、编辑器和选中高亮都在两块之间留出生成点距离的 5%', () => {
  const { cells } = partition([[0, 0], [0, .4], [.6, .4], [.6, 0]], 2)
  const normal = cells[1].point.clone().sub(cells[0].point)
  const distance = normal.length()
  normal.normalize()
  // 在两点连线上分别测量左块最远顶点和右块最近顶点。
  function gap(position, index) {
    let left = -Infinity, right = Infinity
    const p = new Vector3()
    for (let i = 0; i < position.count; i++) {
      const projection = p.fromBufferAttribute(position, i).dot(normal)
      if (index(i) === 0) left = Math.max(left, projection)
      else right = Math.min(right, projection)
    }
    return (right - left) / distance
  }
  const shell = districtShell(cells)
  const { position, aCell } = shell.attributes
  assert.ok(Math.abs(gap(position, i => aCell.getX(i)) - .05) < 1e-6)
  for (const active of [-1, 0, 1]) {
    const { mesh, ids } = buildDistrictGeometry(cells, active, false, Infinity)
    assert.ok(Math.abs(gap(mesh.attributes.position, i => ids[Math.floor(i / 3)]) - .05) < 1e-6)
  }
})

test('从缝隙中央向两侧拾取，都命中相应航区的内壁', () => {
  const { cells } = partition([[0, 0], [0, .4], [.6, .4], [.6, 0]], 2)
  const center = cells[0].point.clone().lerp(cells[1].point, .5)
  const mesh = new Mesh(districtShell(cells))
  for (const [index, cell] of cells.entries()) {
    const direction = cell.point.clone().sub(center)
    const expected = direction.length() * .05
    const [hit] = new Raycaster(center, direction.normalize()).intersectObject(mesh)
    assert.ok(hit && Math.abs(hit.distance - expected) < 1e-6)
    assert.equal(mesh.geometry.attributes.aCell.getX(hit.face.a), index)
    assert.equal(mesh.geometry.attributes.aFace.getX(hit.face.a), 2)
  }
})

for (const { id, name, controlPoints } of STAR_REGIONS) {
  test(`${name}的 ${counts[id]} 块覆盖星区，首页、编辑器和剖面使用相同编号`, () => {
    const n = districtCount(id)
    assert.equal(n, counts[id])
    const { cells, volume } = partition(controlPoints, n)
    assert.equal(cells.length, n)
    assert.ok(cells.every(cell => cell.volume > 0))
    assert.ok(Math.abs(cells.reduce((sum, cell) => sum + cell.volume, 0) - volume) < 1e-9)

    const projection = vertices => ShapeUtils.area(vertices.map(v => new Vector2(v.x, v.z)))
    const area = Math.abs(ShapeUtils.area(controlPoints.map(([x, z]) => new Vector2(x, z))))
    const caps = cells.flatMap(c => surface(c, 0)).filter(f => f.vertices.every(p => Math.abs(p.y) < 1e-9))
    const cutArea = caps.reduce((sum, f) => sum + Math.abs(projection(f.vertices)), 0)
    assert.ok(Math.abs(cutArea - area) < 1e-8)

    const shell = districtShell(cells)
    assert.ok(Object.values(shell.attributes).every(attr => attr.array.every(Number.isFinite)))
    assert.ok(shell.attributes.aCell.array.every(i => Number.isInteger(i) && i >= 0 && i < n))
    const full = districtMap(id, controlPoints)
    // 有间距时，连完全包在星区内部的航区也必须有完整、可拾取的表面。
    assert.equal(shell.attributes.position.count, full.mesh.attributes.position.count)
    assert.deepEqual(shell.attributes.aFace.array, full.mesh.attributes.aFace.array)
    assert.ok(shell.attributes.position.array.every((v, i) =>
      Math.abs(v - full.mesh.attributes.position.array[i]) < 1e-6))
    assert.ok(full.ids.every((value, i) => shell.attributes.aCell.getX(i * 3) === value))
    assert.deepEqual(full.cells.map(c => c.point), cells.map(c => c.point))
    assert.deepEqual([...new Set(full.ids)], cells.map((_, i) => i))
    const cut = districtMap(id, controlPoints, true)
    assert.equal(cut.cells, full.cells)
    cut.mesh.computeBoundingBox()
    assert.ok(Math.abs(cut.mesh.boundingBox.max.y) < 1e-9)
  })
}
