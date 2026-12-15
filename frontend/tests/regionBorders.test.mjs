import assert from 'node:assert/strict'
import test from 'node:test'
import borders from '../../shared/map/regionBorders.json' with { type: 'json' }
import { regionPalette } from '../src/styles/regionPalette.ts'
import { STAR_REGIONS } from '../src/data/starRegions.ts'
import { regionEdges } from '../src/galaxy/regionEdges.ts'

const regions = STAR_REGIONS.map(r => ({ id: r.id, vertices: r.controlPoints, color: regionPalette[r.id].edgeColor }))
const segments = new Map()
for (const { id, vertices } of regions) {
  vertices.forEach((a, i) => {
    const b = vertices[(i + 1) % vertices.length]
    const key = [String(a), String(b)].sort().join('/')
    if (!segments.has(key)) segments.set(key, [])
    segments.get(key).push({ id, a, b })
  })
}

test('八个星区沿共边反向拼接，外圈闭合且无内部空隙', () => {
  for (const keys of Object.values(borders.regions)) {
    const arcs = keys.map(k => k.startsWith('-') ? [...borders.paths[k.slice(1)]].reverse() : borders.paths[k])
    arcs.forEach((arc, i) => assert.deepEqual(arc[0], arcs.at(i - 1).at(-1)))
  }
  const outer = new Map(), neighbors = new Set()
  for (const edges of segments.values()) {
    const [e, other] = edges
    assert.notDeepEqual(e.a, e.b)
    if (edges.length === 1) {
      assert.ok(!outer.has(String(e.a)), '外圈不能分叉')
      outer.set(String(e.a), String(e.b))
    } else {
      assert.equal(edges.length, 2)
      assert.notEqual(e.id, other.id)
      assert.deepEqual(e.a, other.b)
      assert.deepEqual(e.b, other.a)
      neighbors.add([e.id, other.id].sort().join('/'))
    }
  }
  assert.equal(neighbors.size, 15)
  const start = outer.keys().next().value
  let p = start
  do {
    const next = outer.get(p)
    assert.ok(outer.delete(p), '外圈断开')
    p = next
  } while (p !== start)
  assert.equal(outer.size, 0, '星区之间出现内环或空洞')
})

test('边界没有自交、跨区穿插或悬在另一条边中间的端点', () => {
  const edges = [...segments.values()].map(([e]) => e)
  const side = (a, b, p) => {
    const d = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    return Math.abs(d) < 1e-10 ? 0 : Math.sign(d)
  }
  const inside = (a, b, p) => !side(a, b, p) &&
    (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) < 0
  for (let i = 0; i < edges.length; i++) {
    const { a, b } = edges[i]
    for (let j = i + 1; j < edges.length; j++) {
      const { a: c, b: d } = edges[j]
      const cross = side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
      if (cross || inside(a, b, c) || inside(a, b, d) || inside(c, d, a) || inside(c, d, b)) {
        assert.fail(`边界冲突 ${a} → ${b} / ${c} → ${d}`)
      }
    }
  }
})

test('公共边与交点仅绘制一次，立体王庭接管自身边界', () => {
  const base = regionEdges(regions)
  const nodes = new Set(regions.flatMap(r => r.vertices.map(String)))
  assert.equal(base.points.length, 2 * segments.size)
  assert.equal(base.positions.length, 3 * nodes.size)
  const volume = regionEdges(regions, 'wangting')
  const outline = regions.find(r => r.id === 'wangting').vertices
  assert.equal(base.points.length - volume.points.length, 2 * outline.length)
  assert.equal(base.positions.length - volume.positions.length, 3 * outline.length)
  const all = regionEdges(regions, new Set(regions.map(r => r.id)))
  assert.equal(all.points.length, 0)
  assert.equal(all.positions.length, 0)
})
