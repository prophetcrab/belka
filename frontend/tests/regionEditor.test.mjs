import assert from 'node:assert/strict'
import test from 'node:test'
import {
  changePoint, hitTest, labelPoint, linkBorders, mapPoint, record, travel,
} from '../src/pages/regionEditor/geometry.ts'

test('绘制坐标保留两位小数，吸附与手动编辑共用星图范围', () => {
  assert.deepEqual(mapPoint(1.237, -3.192), [1.24, -3.19])
  assert.deepEqual(mapPoint(1.237, -3.192, true), [1.2, -3.2])
  assert.deepEqual(mapPoint(-10, 11), [-7.5, 7.5])
})

test('选点优先于插点，插点投影到线段上，开放航道没有首尾连线', () => {
  const path = [[0, 0], [80, 0], [80, 80]]
  assert.deepEqual(hitTest(path, [73, 2], false), { index: 1 })
  assert.deepEqual(hitTest(path, [50, 3], false), { index: 1, projection: [50, 0] })
  assert.equal(hitTest(path, [50, -12], true), undefined)
  assert.equal(hitTest(path, [40, 40], false), undefined)
  assert.deepEqual(hitTest(path, [40, 40], true), { index: 3, projection: [40, 40] })
  assert.equal(hitTest([], [0, 0], true), undefined)
  assert.equal(hitTest([[1, 1], [1, 1]], [60, 40], true), undefined)
})

test('移动共享顶点同时处理多个邻区，不改动相近但不重合的点或原始数据', () => {
  const path = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const near = [[1.01, 1], [2, 3], [3, 2]]
  const borders = { a: [[1, 1], [1, 0], [2, 1]], b: [[0, 1], [1, 1], [0, 2]], near }
  const changed = changePoint(path, 2, [1.2, 1.2])
  const next = linkBorders(borders, path, changed, 2)
  assert.deepEqual(next.a[0], changed[2])
  assert.deepEqual(next.b[1], changed[2])
  assert.equal(next.near, near)
  assert.deepEqual(borders.a[0], [1, 1])
  assert.equal(changePoint(path, 2, [1, 1]), path)
})

test('只在完整共边插点，兼容反向共边和跨首尾边，删除可还原', () => {
  const path = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const borders = { a: [[0, 1], [-1, 0], [0, 0]], b: [[0, 0], [0, 1], [-2, 2]], c: [[0, 0], [1, 2], [1, 3]] }
  const next = [...path, [0, .5]]
  const inserted = linkBorders(borders, path, next, 4)
  assert.deepEqual(inserted.a, [...borders.a, [0, .5]])
  assert.deepEqual(inserted.b[1], [0, .5])
  assert.equal(inserted.c, borders.c)
  assert.deepEqual(linkBorders(inserted, next, path, 4), borders)
})

test('一次移动只占一步撤销，选点和邻区同时还原，新操作清空重做', () => {
  const start = { vertices: [[1, 1]], index: 0, borders: { a: [[1, 1]] } }
  const moved = { vertices: [[2, 2]], index: 0, borders: { a: [[2, 2]] } }
  const empty = { past: [], future: [] }
  assert.equal(travel(empty, start, false), undefined)
  const edited = record(empty, start)
  const undo = travel(edited, moved, false)
  assert.equal(undo.next, start)
  assert.equal(travel(undo.history, start, true).next, moved)
  assert.equal(travel(record(undo.history, start), moved, true), undefined)
  let history = empty
  for (let i = 0; i < 100; i++) history = record(history, { ...start, index: i })
  assert.equal(history.past.length, 80)
  assert.equal(history.past[0].index, 20)
})

test('星区名称落在凹多边形内部', () => {
  const [x, z] = labelPoint([[0, 0], [5, 0], [5, 1], [1, 1], [1, 4], [5, 4], [5, 5], [0, 5]])
  assert.ok(x > 0 && x < 5 && z > 0 && z < 5)
  assert.ok(x < 1 || z < 1 || z > 4)
})
