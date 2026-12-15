import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Raycaster, ShaderMaterial, Uint16BufferAttribute, Vector3 } from 'three'
import { applyProps } from '@react-three/fiber'
import { DistrictHover } from '../src/galaxy/wangting/hover.ts'
import { districtRaycast } from '../src/galaxy/wangting/picking.ts'
import { districtShell } from '../src/galaxy/wangting/shell.ts'
import { districtBoundary } from '../src/galaxy/wangting/boundary.ts'
import { buildDistrictGeometry } from '../src/galaxy/wangting/geometry.ts'
import { partition } from '../src/galaxy/wangting/partition.ts'

test('材质同步接收悬停编号与触点，移开后不保留上一块高亮', () => {
  const h = new DistrictHover()
  const material = new ShaderMaterial()
  applyProps(material, { uniforms: h.uniforms })
  for (const i of [0, 17, 12, 17, -1]) {
    h.target.set(i / 10, .1, 2)
    h.pointAt(i)
    assert.deepEqual(material.uniforms.uHover.value.toArray(), [i / 10, .1, 2, i])
    assert.equal(h.dwell, 0)
  }
  material.dispose()
})

test('单个四边形柱体有十二条空间棱，不显示采样网或三角形对角线', () => {
  const { cells } = partition([[-.1, -.1], [-.1, .1], [.1, .1], [.1, -.1]], 1)
  const shell = districtShell(cells)
  const full = districtBoundary(shell, 0)
  assert.equal(full.attributes.position.count, 24)
  // 每条棱的两侧各有一个三角形，每个三角形的两个端点对应零重心分量。
  assert.equal(shell.attributes.aEdge.array.filter(n => n === 0).length, 12 * 2 * 2)
  const { mesh } = buildDistrictGeometry(cells, -1, false, 0)
  mesh.setAttribute('aCell', new Uint16BufferAttribute(mesh.attributes.position.count, 1))
  const cut = districtBoundary(mesh, 0)
  cut.computeBoundingBox()
  assert.ok(cut.boundingBox.min.y < 0)
  assert.ok(cut.boundingBox.max.y <= 1e-7)
  assert.ok(full.attributes.position.array.some((v, i) => i % 3 === 1 && v > 0))
})

test('同一航区内移动不会重置标牌的等待时间', () => {
  const h = new DistrictHover()
  h.pointAt(12)
  h.dwell = .1
  h.target.set(3, .2, 1)
  h.pointAt(12)
  assert.equal(h.dwell, .1)
  assert.deepEqual(h.uniforms.uHover.value.toArray(), [3, .2, 1, 12])
  h.pointAt(17)
  assert.equal(h.dwell, 0)
})

test('分块拾取和逐三角形拾取在旋转、缩放和射线截断时一致', () => {
  const { cells } = partition([[-1, -1], [-1, 1], [1, 1], [1, -1]], 65)
  const mesh = new Mesh(districtShell(cells))
  mesh.rotation.y = .37
  mesh.scale.y = .74
  mesh.position.y = .08
  mesh.updateMatrixWorld()
  const origin = new Vector3(.3, 1.9, 2)
  let hits = 0
  for (let i = 0; i < 100; i++) {
    const dir = new Vector3((i % 10 - 4.5) * .27, 0, (Math.floor(i / 10) - 4.5) * .27)
    const ray = new Raycaster(origin, dir.sub(origin).normalize(), i % 5 ? 0 : 2.6, i % 3 ? 6 : 2.7)
    const [expected] = ray.intersectObject(mesh)
    const actual = []
    districtRaycast.call(mesh, ray, actual)
    assert.equal(actual.length, expected ? 1 : 0)
    if (expected) {
      hits++
      assert.equal(actual[0].faceIndex, expected.faceIndex)
      assert.ok(actual[0].point.distanceTo(expected.point) < 1e-7)
    }
  }
  assert.ok(hits > 10 && hits < 100)
})
