import assert from 'node:assert/strict'
import test from 'node:test'
import { request, ApiError } from '../src/api/client.ts'
import { saveDistrictInfo, deleteWorld, moveWorld, saveWorld } from '../src/api/map.ts'
import { listSpecies } from '../src/api/content.ts'
import { createDoc } from '../src/api/archive.ts'
import { groupWorlds, worldRecord, loadEditor, renameDistrict, saveChanges } from '../src/pages/regionEditor/editorData.ts'

function mockApi(t, reply = () => null) {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, { method, body, signal, headers }) => {
    if (body) assert.equal(headers['Content-Type'], 'application/json')
    calls.push({ url, method, body: body && JSON.parse(body), signal })
    return Response.json({ code: 200, message: 'ok', data: reply(url) ?? null })
  })
  return calls
}

test('公共客户端处理 HTTP、业务错误、非 JSON 响应与取消', async t => {
  const abort = new DOMException('cancel', 'AbortError')
  const responses = [
    Response.json({ code: 404, message: '暂无角色' }, { status: 404 }),
    Response.json({ code: 409, message: '冲突' }),
    new Response('bad gateway', { status: 502 }),
  ]
  t.mock.method(globalThis, 'fetch', async () => {
    if (!responses.length) throw abort
    return responses.shift()
  })
  for (const code of [404, 409, 502]) {
    await assert.rejects(request('/demo'), e => e instanceof ApiError && e.code === code)
  }
  await assert.rejects(request('/demo'), e => e === abort)
})

test('内容接口编码查询、传递取消信号、解析物种 JSON 并序列化写入', async t => {
  const calls = mockApi(t, () => [{ data: '{"stats":[]}' }, { data: 'bad' }, { data: { sections: [] } }])
  const { signal } = new AbortController()
  const rows = await listSpecies(signal, '智慧 & 野生')
  assert.equal(calls[0].url, '/api/species?category=' + encodeURIComponent('智慧 & 野生'))
  assert.equal(calls[0].signal, signal)
  assert.deepEqual(rows.map(r => r.data), [{ stats: [] }, null, { sections: [] }])
  await createDoc({ title: '王庭' })
  assert.equal(calls[1].method, 'POST')
  assert.deepEqual(calls[1].body, { title: '王庭' })
})

test('编辑器加载与切换不会写库，星区只提交发生变化的字段', async t => {
  const calls = mockApi(t, url => ({
    '/api/regions': [{ region_id: 'r', name: '旧名', vertices: [[0, 0]], color: '#fff' }],
    '/api/nations': [], '/api/districts': {}, '/api/routes': {}, '/api/worlds': [],
  })[url])
  const drawing = await loadEditor(new AbortController().signal)
  await saveChanges(drawing, { ...drawing })
  assert.equal(calls.length, 5)
  assert.ok(calls.every(c => c.method === 'GET'))
  await saveChanges(drawing, { ...drawing, regions: [{ ...drawing.regions[0], name: '新名' }] })
  assert.equal(calls.length, 6)
  assert.equal(calls[5].url, '/api/regions/r')
  assert.deepEqual(calls[5].body, { name: '新名' })
})

test('仅保存变化的手绘几何，保留空间块，删除名称编码，资料不携带顶点', async t => {
  const calls = mockApi(t)
  const shape = { name: '甲 #1', drawn: true, vertices: [[0, 0]] }
  const other = { ...shape, name: '乙' }
  const before = { nations: [], regions: [], districts: { wangting: [shape], x: [shape, other] }, routes: { x: [shape] } }
  const edited = { ...shape, vertices: [[1, 1]], description: '资料' }
  await saveChanges(before, { ...before, districts: { wangting: [edited], x: [edited, other] }, routes: { x: [] } })
  assert.equal(calls.length, 2)
  assert.equal(calls[0].url, '/api/regions/x/districts')
  assert.deepEqual(calls[0].body, { ...shape, vertices: [[1, 1]] })
  assert.equal(calls[1].method, 'DELETE')
  assert.equal(calls[1].url, '/api/regions/x/routes/' + encodeURIComponent(shape.name))
  await saveDistrictInfo('x', '乙', { description: '新资料' })
  assert.deepEqual(calls[2].body, { name: '乙', description: '新资料' })
})

test('航区改名只提交原名、新名与修改的资料，世界与手绘边界跟随新名', async t => {
  const calls = mockApi(t)
  const district = { name: '旧航区', drawn: true, vertices: [[1, 2]], cell_index: null }
  const worlds = { 'x/旧航区': [{ name: '世界' }], 'y/旧航区': [{ name: '外域' }] }
  const before = { nations: [], regions: [], routes: {}, districts: { x: [district], y: [district] }, worlds }
  await saveDistrictInfo('x', '新航区', { capital: '首府' }, '旧航区')
  assert.deepEqual(calls[0].body, { previous_name: '旧航区', name: '新航区', capital: '首府' })
  const renamed = { ...before, ...renameDistrict(before, 'x', '旧航区', '新航区') }
  assert.equal(renamed.districts.x[0].name, '新航区')
  assert.equal(renamed.districts.x[0].vertices, district.vertices)
  assert.equal(renamed.districts.y[0], district)
  assert.equal(renamed.worlds['x/新航区'], worlds['x/旧航区'])
  assert.equal(renamed.worlds['x/旧航区'], undefined)
  assert.equal(renamed.worlds['y/旧航区'], worlds['y/旧航区'])
  const edited = { ...renamed.districts.x[0], vertices: [[4, 5]] }
  await saveChanges(renamed, { ...renamed, districts: { ...renamed.districts, x: [edited] } })
  assert.equal(calls.length, 2)
  assert.equal(calls[1].method, 'PUT')
  assert.equal(calls[1].body.name, '新航区')
})

test('兼容旧世界归属，原点和未放置坐标分别往返', async t => {
  const calls = mockApi(t)
  const records = groupWorlds([{ region_id: 'r', district_name: '北部', position: [0, 0] },
    { region_id: 'r', owner_name: '北部', position: null }])
  const [a, b] = records['r/北部'].map(w => worldRecord('r/北部', w))
  assert.equal(a.owner_name, '北部')
  assert.deepEqual(a.position, [0, 0])
  assert.equal(b.position, null)
  assert.ok(!('planetCount' in a))
  await deleteWorld('r', '北部', 'A?B')
  assert.equal(calls[0].url, '/api/worlds/r/' + encodeURIComponent('北部') + '/A%3FB')
})

test('移动世界只提交 XYZ，按星区、归属和名称分别编码路径', async t => {
  const calls = mockApi(t)
  const position = [0, -.01, 2.3]
  await moveWorld('r', '北部', '甲 #1', position)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/api/worlds/r/' + encodeURIComponent('北部') + '/' + encodeURIComponent('甲 #1') + '/position')
  assert.equal(calls[0].method, 'PUT')
  assert.deepEqual(calls[0].body, { position })
})

test('新建世界提交初始坐标，编辑已有资料不回写旧坐标', async t => {
  const calls = mockApi(t)
  const data = { name: '新名称', owner_name: '航区', region_id: 'r', position: [2, 1, 3] }
  await saveWorld({ ...data, previous_name: null })
  await saveWorld({ ...data, previous_name: '原名称' })
  assert.deepEqual(calls[0].body.position, data.position)
  assert.equal(calls[1].body.previous_name, '原名称')
  assert.ok(!('position' in calls[1].body))
})
