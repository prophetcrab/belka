import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { STAR_REGIONS } from '../src/data/starRegions.ts'
import { partition, surface } from '../src/galaxy/wangting/partition.ts'
import { districtMap } from '../src/galaxy/wangting/map.ts'
import { districtShell } from '../src/galaxy/wangting/shell.ts'

const boundary = STAR_REGIONS.find(r => r.id === 'wangting').controlPoints
const { cells, volume, area, minY, maxY } = partition(boundary, 357, 357)

test('正式星图复用预览方案，每块可拾取，王庭世界落在王庭航区', () => {
  const model = districtMap('wangting', boundary)
  assert.equal(districtMap('wangting', structuredClone(boundary)), model)
  assert.deepEqual(model.cells.map(c => c.point), cells.map(c => c.point))
  assert.equal(model.mesh.getAttribute('position').count, model.ids.length * 3)
  assert.deepEqual([...new Set(model.ids)], cells.map((_, i) => i))
  const world = new Vector3(-3.86, 0, 0.41)
  const d = model.cells.map(c => c.point.distanceToSquared(world))
  assert.equal(d.indexOf(Math.min(...d)), 183)
  const section = districtMap('wangting', boundary, true)
  assert.equal(section.cells, model.cells)
  assert.ok(section.ids.length < model.ids.length)
  section.mesh.computeBoundingBox()
  assert.ok(Math.abs(section.mesh.boundingBox.max.y) < 1e-9)
  assert.equal(districtMap('wangting', boundary), model)
})

test('王庭星区分成 357 个航区，体积守恒且中央剖面恰好覆盖原投影', () => {
  assert.equal(cells.length, 357)
  assert.ok(cells.every(c => c.volume > 0))
  assert.ok(Math.abs(cells.reduce((sum, c) => sum + c.volume, 0) - volume) < 1e-9)
  const caps = cells.flatMap(c => surface(c, 0)).filter(f => f.vertices.every(p => Math.abs(p.y) < 1e-9))
  let sum = 0
  for (const { vertices } of caps) {
    const a = vertices[0]
    for (let i = 2; i < vertices.length; i++) {
      const b = vertices[i - 1], c = vertices[i]
      sum += ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)) / 2
    }
  }
  assert.ok(Math.abs(area - 6.8767) < 1e-9)
  assert.ok(Math.abs(sum - area) < 1e-9)
})

test('关闭间距后，首页透明外壳去掉内壁和采样拼缝仍覆盖原星区', () => {
  const source = districtMap('wangting', boundary).cells
  const shell = districtShell(source, 0)
  const full = districtMap('wangting', boundary)
  assert.equal(full.cells, source)
  assert.equal(districtShell(districtMap('wangting', structuredClone(boundary)).cells, 0), shell)
  const { position, aCell, aEdge } = shell.attributes
  assert.ok(position.count < full.mesh.attributes.position.count / 3)
  assert.equal(aCell.count, position.count)
  assert.equal(aEdge.count, position.count)
  assert.ok(aEdge.array.includes(-1) && aEdge.array.includes(0))
  let top = 0, bottom = 0, enclosed = 0
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), cross = new Vector3()
  for (let i = 0; i < position.count; i += 3) {
    assert.ok(source[aCell.getX(i)])
    assert.equal(aCell.getX(i), aCell.getX(i + 1))
    assert.equal(aCell.getX(i), aCell.getX(i + 2))
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, i + 1)
    c.fromBufferAttribute(position, i + 2)
    cross.crossVectors(b.sub(a), c.sub(a))
    enclosed += a.dot(cross) / 6
    top += Math.max(0, cross.y) / 2
    bottom += Math.max(0, -cross.y) / 2
  }
  assert.ok(Math.abs(top - area) < 1e-5 && Math.abs(bottom - area) < 1e-5)
  assert.ok(Math.abs(enclosed - volume) < 1e-5)
})

test('所有外表面顶点归属最近的三维生成点，每个空间块的棱成对闭合', () => {
  const key = p => p.toArray().map(v => Math.round(v * 1e7)).join(',')
  for (const cell of cells) {
    const edges = new Map()
    for (const { vertices } of surface(cell)) {
      let a = key(vertices.at(-1))
      for (const p of vertices) {
        const d = p.distanceToSquared(cell.point)
        assert.ok(cells.every(c => p.distanceToSquared(c.point) >= d - 1e-8))
        const b = key(p)
        const id = a < b ? a + '/' + b : b + '/' + a
        edges.set(id, (edges.get(id) ?? 0) + (a < b ? 1 : -1))
        a = b
      }
    }
    assert.ok([...edges.values()].every(v => v === 0))
  }
})

test('相同种子可复现，重新划分时全部 357 个生成点都会改变', () => {
  const points = seed => partition(boundary, 357, seed).cells.map(c => c.point)
  assert.deepEqual(points(357), cells.map(c => c.point))
  const next = points(358)
  const prior = new Set(cells.map(c => c.point.toArray().join(',')))
  assert.equal(next.length, 357)
  assert.ok(next.every(p => !prior.has(p.toArray().join(','))))
})

function verticalIntervals(x, z) {
  const ray = new Ray(new Vector3(x, 1, z), new Vector3(0, -1, 0))
  const intervals = []
  for (const cell of cells) {
    const heights = []
    for (const { vertices: v } of surface(cell)) {
      for (let i = 2; i < v.length; i++) {
        const hit = ray.intersectTriangle(v[0], v[i - 1], v[i], false, new Vector3())
        if (hit) heights.push(hit.y)
      }
    }
    if (heights.length) intervals.push([Math.min(...heights), Math.max(...heights)])
  }
  return intervals.sort((a, b) => a[0] - b[0])
}

test('星区内同一垂线穿过多个航区，上下分界面无缝衔接', () => {
  const intervals = verticalIntervals(-4.7, 0.2)
  assert.ok(intervals.length > 1)
  for (let i = 1; i < intervals.length; i++) {
    assert.ok(Math.abs(intervals[i - 1][1] - intervals[i][0]) < 1e-9)
  }
})

test('星区内部的上下表面各自起伏，重新划分航区不改变外形', () => {
  const heights = [-5.8, -5.25, -4.7, -4.15, -3.6].map(x => {
    const sections = verticalIntervals(x, 0.2)
    return [sections[0][0], sections.at(-1)[1]]
  })
  assert.ok(heights.every(([lo, hi]) => minY <= lo && lo < 0 && hi > 0 && hi <= maxY))
  // 等距采样的二阶差分能区分真正的起伏与单纯的平面倾斜。
  for (const side of [0, 1]) {
    const y = heights.map(pair => pair[side])
    assert.ok(y.slice(2).some((v, i) => Math.abs(v - 2 * y[i + 1] + y[i]) > 0.01))
  }
  assert.ok(heights.some(([lo, hi]) => Math.abs(lo + hi) > 0.01))
  const next = partition(boundary, 357, 358)
  assert.deepEqual([next.minY, next.maxY, next.volume], [minY, maxY, volume])
})
