import assert from 'node:assert/strict'
import test from 'node:test'
import { Euler, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { MODULES } from '../src/sidebar/config.ts'
import { SUB_MENUS } from '../src/data/navigation.ts'
import { STAR_REGIONS, isBelkaRegion } from '../src/data/starRegions.ts'
import { districtCount } from '../src/data/districts.ts'
import { LIGHT_YEARS_PER_UNIT } from '../src/galaxy/starField.ts'
import { partition } from '../src/galaxy/wangting/partition.ts'
import { buildDistrictGeometry } from '../src/galaxy/wangting/geometry.ts'
import { districtWorlds, measureSpace, placedWorlds, prepareSpace, wireframe } from '../src/pages/administration/districtSpace.ts'
import { districtLabel, searchDistricts } from '../src/pages/administration/searchDistricts.ts'
import {
  MIN_INTERIOR_ZOOM, districtOrientation, projectDistrict, updateSkyCamera,
} from '../src/pages/administration/districtCamera.ts'
import { districtPlan } from '../src/pages/administration/districtPlan.ts'
import { empireTerritory } from '../src/pages/administration/territory.ts'
import { stellarSurvey } from '../src/pages/administration/galaxySurvey.ts'
import { bounds, flyBetween, labelPoint, sectorBorders, wheelFactor } from '../src/pages/administration/mapGeometry.ts'

test('政务院位于骑士团之前，二级菜单按指定顺序展示四个栏目', () => {
  const index = MODULES.findIndex(item => item.label === '政务院')
  assert.ok(index >= 0)
  assert.equal(MODULES[index + 1].label, '骑士团')
  const entries = SUB_MENUS[MODULES[index].id]
  assert.deepEqual(entries.map(item => item.label), ['帝国概览', '行政区划', '政令公报', '政务院结构'])
  assert.equal(new Set(entries.map(item => item.id)).size, entries.length)
})

test('行政区划识别两种贝尔卡标识，排除其他国家及未归属星区', () => {
  assert.ok(STAR_REGIONS.every(isBelkaRegion))
  const regions = ['贝尔卡帝国', '娜迦帝国', '', 'belka'].map(nationId => ({ nationId }))
  assert.deepEqual(regions.filter(isBelkaRegion), [regions[0], regions[3]])
})

test('M34 星盘面积、盘面恒星和全星图样本按各自的基准统计', () => {
  const { area, disk, all, inner } = stellarSurvey(STAR_REGIONS)
  assert.equal((100 * area).toFixed(2), '25.31')
  assert.equal((100 * inner.sample).toFixed(2), '60.53')
  assert.equal((100 * inner.area).toFixed(2), '16.00')
  assert.deepEqual(disk, { inside: 121290, total: 178000 })
  assert.deepEqual(all, { inside: 138967, total: 198896 })
})

test('测绘使用传入边界，忽略未绘制星区，星区重叠时每个光源只计一次', () => {
  const full = { controlPoints: [[-9, -9], [-9, 9], [9, 9], [9, -9]] }
  const { disk, all } = stellarSurvey([full, full, { controlPoints: [] }])
  assert.equal(disk.inside, disk.total)
  assert.equal(all.inside, all.total)
})

test('帝国疆域与八星区的完整分区体积一致，最大跨度跨越星区边界', () => {
  const empire = empireTerritory(STAR_REGIONS)
  assert.equal(empire.sectors.length, 8)
  assert.equal(empire.districts, 2037)
  let total = 0
  for (const { region, districts, cubicLightYears } of empire.sectors) {
    const { cells } = partition(region.controlPoints, districts)
    const volume = cells.reduce((v, cell) => v + cell.volume, 0) * LIGHT_YEARS_PER_UNIT ** 3
    assert.ok(Math.abs(volume - cubicLightYears) / volume < 1e-9)
    total += volume
  }
  assert.ok(Math.abs(total - empire.cubicLightYears) / total < 1e-9)
  assert.ok(empire.spanLightYears > Math.max(...empire.sectors.map(s => s.spanLightYears)))
  assert.equal(Math.round(empire.spanLightYears), 339956)
})

test('概览按现有边界重算，手绘星区只计入有完整轮廓的航区', () => {
  const controlPoints = [[1, 0], [1.2, .1], [1, .2]]
  const region = { id: 'manual', controlPoints }
  const empire = empireTerritory([region, { id: 'blank', controlPoints: [] }], {
    manual: [{ drawn: true, vertices: controlPoints }, { drawn: true, vertices: [] }, { drawn: false, vertices: controlPoints }],
  })
  assert.equal(empire.districts, 1)
  assert.equal(empire.sectors.length, 1)
  assert.equal(empire.cubicLightYears, empire.sectors[0].cubicLightYears)
  assert.equal(empire.spanLightYears, empire.sectors[0].spanLightYears)
  assert.equal(empireTerritory([]).cubicLightYears, 0)
})

test('两级地图共用投影，星区位置沿直线平滑移动，反向切换可还原原视角', () => {
  const empire = { x: 180, y: -75, scale: 65, detail: 0 }
  for (const scale of [65, 120, 860, 32]) {
    const region = { x: 650, y: 92, scale, detail: 1 }
    const position = view => [view.x - 3.4 * view.scale, view.y + .5 * view.scale]
    const [x0, y0] = position(empire), [x1, y1] = position(region)
    assert.deepEqual(flyBetween(empire, region, 0), empire)
    assert.deepEqual(flyBetween(empire, region, 1), region)
    for (const t of [.1, .35, .5, .8, .95]) {
      const frame = flyBetween(empire, region, t)
      const [x, y] = position(frame)
      assert.ok(Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) < 1e-8)
      const reverse = flyBetween(region, empire, 1 - t)
      for (const key of Object.keys(frame)) assert.ok(Math.abs(frame[key] - reverse[key]) < 1e-9)
      assert.deepEqual(flyBetween(frame, empire, 0), frame)
      assert.deepEqual(flyBetween(frame, empire, 1), empire)
    }
  }
})

function inside({ x, y }, polygon) {
  let hit = false
  let [a, b] = polygon.at(-1)
  for (const [c, d] of polygon) {
    if ((b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b)) hit = !hit
    a = c
    b = d
  }
  return hit
}

test('行政区划沿用星图原坐标，反向共边只描一次且不进入外轮廓', () => {
  const left = [[0, 0], [.531, .148], [.45, .9]]
  const right = [[.45, .9], [.531, .148], [1, 0]]
  const { outer, inner } = sectorBorders([left, right])
  assert.equal(inner, 'M0.45,0.9L0.531,0.148')
  assert.equal(outer.split('M').length - 1, 4)
  assert.ok(!outer.includes(inner))
  const lines = sectorBorders(STAR_REGIONS.map(r => r.controlPoints))
  const segments = path => path.split('M').length - 1
  assert.equal(segments(lines.inner) * 2 + segments(lines.outer),
    STAR_REGIONS.reduce((n, r) => n + r.controlPoints.length, 0))
})

test('王庭航区的立体图与正式星图使用同一组外棱，剔除内部三角网', () => {
  const { controlPoints } = STAR_REGIONS.find(region => region.id === 'wangting')
  const cells = partition(controlPoints, 357).cells
  const { space } = districtPlan(controlPoints, 357)[183]
  const { mesh, wire } = buildDistrictGeometry([cells[183]], 0, true, Infinity)
  const edgeKey = (a, b) => [a, b].map(v => Array.from(v, Math.fround).join(',')).sort().join('/')
  const coords = wire.getAttribute('position').array
  const expected = new Set()
  for (let i = 0; i < coords.length; i += 6) {
    expected.add(edgeKey(coords.slice(i, i + 3), coords.slice(i + 3, i + 6)))
  }
  const actual = space.edges.map(({ a, b }) => edgeKey(space.points[a], space.points[b]))
  assert.equal(actual.length, expected.size)
  assert.deepEqual(new Set(actual), expected)
  mesh.dispose()
  wire.dispose()
})

test('平面图与立体图按同一比例换算滚轮单位，单次缩放有上限', () => {
  const factor = (deltaY, deltaMode) => wheelFactor({ deltaY, deltaMode }, 480)
  assert.equal(factor(32, 0), factor(2, 1))
  assert.equal(factor(-120, 0), factor(-.25, 2))
  assert.equal(factor(240, 0), factor(3, 2))
  assert.ok(factor(32, 0) < 1)
  assert.ok(Math.abs(factor(32, 0) * factor(-32, 0) - 1) < 1e-10)
})

test('默认航区名称只显示一次编号，另行命名与手绘航区保留原名', () => {
  const fallback = { code: '101', name: '航区 101', named: false }
  assert.deepEqual(districtLabel('101'), fallback)
  assert.deepEqual(districtLabel('101', '航区 101'), fallback)
  assert.deepEqual(districtLabel('184', '王庭航区'), { code: '184', name: '王庭航区', named: true })
  assert.deepEqual(districtLabel('', '手绘航区'), { code: '', name: '手绘航区', named: true })
})

test('航区搜索按名称和编号匹配，精确编号优先且保持地图下标', () => {
  const cells = [
    districtLabel('101'), districtLabel('184', '王庭航区'), districtLabel('001'),
    districtLabel('051', '海拉利昂航区'), districtLabel('', '手绘航区'),
  ]
  assert.deepEqual(searchDistricts(cells, '  '), [0, 1, 2, 3, 4])
  for (const text of ['王庭', '王庭航区', '１８４', '航区184', '184 · 王庭航区']) {
    assert.deepEqual(searchDistricts(cells, text), [1])
  }
  assert.equal(searchDistricts(cells, '1')[0], 2)
  assert.deepEqual(searchDistricts(cells, '51'), [3])
  assert.deepEqual(searchDistricts(cells, '手绘'), [4])
  assert.deepEqual(searchDistricts(cells, '不存在'), [])
})

test('星空镜头使用航区在星盘上的位置，跟随水平和俯仰角，整圈后重新对齐', () => {
  const camera = new PerspectiveCamera()
  const lens = { width: 690, height: 492, focal: 199, x: 345, y: 264, distance: .1, interior: 0 }
  const model = { center: new Vector3(-5, .05, 1), radius: .3 }
  function sky(pitch, yaw) {
    const rotation = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, 0))
    updateSkyCamera(camera, { ...lens, model, rotation })
    const direction = camera.getWorldDirection(new Vector3())
    assert.ok(camera.position.clone().addScaledVector(direction, 2 * model.radius).distanceTo(model.center) < 1e-10)
    return new Vector3(12, -10, -300).project(camera)
  }
  const initial = sky(.23, -.58)
  assert.ok(initial.distanceTo(sky(.23, -.25)) > .01)
  assert.ok(initial.distanceTo(sky(.5, -.58)) > .01)
  assert.ok(initial.distanceTo(sky(.23, 2 * Math.PI - .58)) < 1e-10)
})

test('航区体积换算为立方光年，最大跨度取三维边界最远两点的直线距离', () => {
  // 三条直角棱长为 2、3、4 的四面体，最长边为 5，短于包围盒对角线。
  const points = [[0, 0, 0], [2, 0, 0], [0, 3, 0], [0, 0, 4]]
  const metrics = measureSpace({ points, volume: 4 })
  assert.equal(metrics.cubicLightYears, 4 * LIGHT_YEARS_PER_UNIT ** 3)
  assert.equal(metrics.spanLightYears, 5 * LIGHT_YEARS_PER_UNIT)
  const moved = points.map(([x, y, z]) => [z - 10, x + 2, -y])
  assert.deepEqual(measureSpace({ points: moved, volume: 4 }), metrics)
})

test('立体图从选中的航区起点展开，缩到最小时切回完整外框', () => {
  const { controlPoints } = STAR_REGIONS.find(region => region.id === 'wangting')
  const { space } = districtPlan(controlPoints, 357)[180]
  const model = prepareSpace(space)
  const frame = { width: 690, height: 492, originX: 108, originY: 329 }
  const home = { ...districtOrientation(model.center), zoom: 1, x: 0, y: 0 }
  const project = (progress, zoom = 1) => projectDistrict(space, model, { ...home, zoom }, { ...frame, progress })
  const start = project(0).lens, half = project(.5).lens, end = project(1).lens
  assert.deepEqual([start.x, start.y, start.interior], [frame.originX, frame.originY, 0])
  assert.deepEqual([end.x, end.y, end.interior], [345, 264, 1])
  assert.deepEqual([half.x, half.y, half.interior], [(start.x + end.x) / 2, (start.y + end.y) / 2, .5])
  assert.equal(start.focal, end.focal)
  const outer = project(1, MIN_INTERIOR_ZOOM)
  assert.equal(outer.lens.interior, 0)
  assert.equal(outer.paths.join('').match(/M/g).length, space.edges.length)
})

test('区内星空与虚线共用边界内侧的观察点，缩放、平移后投影仍重合', () => {
  const { controlPoints } = STAR_REGIONS.find(region => region.id === 'wangting')
  const { space } = districtPlan(controlPoints, 357)[180]
  const model = prepareSpace(space)
  const camera = new PerspectiveCamera()
  const frame = { width: 690, height: 492, originX: 108, originY: 329, progress: 1 }
  const views = [
    { ...districtOrientation(model.center), zoom: 1, x: 0, y: 0 },
    { pitch: .4, yaw: 3, interior: 1, zoom: 2, x: .08, y: -.2 },
    { pitch: Math.PI / 2, yaw: 0, interior: 1, zoom: 1.5, x: -.16, y: -.12 },
  ]
  for (const view of views) {
    const { lens } = projectDistrict(space, model, view, frame)
    const { rotation, distance, focal, x, y } = lens
    updateSkyCamera(camera, lens)
    assert.ok(Math.abs(camera.position.distanceTo(model.center) - distance) < 1e-10)
    for (const p of model.points) {
      const local = p.clone().applyMatrix4(rotation)
      if (distance - local.z < model.radius * .025) continue
      const ndc = p.clone().add(model.center).project(camera)
      const k = focal / (distance - local.z)
      assert.ok(Math.abs((1 + ndc.x) * 345 - (x + local.x * k)) < 1e-7)
      assert.ok(Math.abs((1 - ndc.y) * 246 - (y - local.y * k)) < 1e-7)
    }
  }
})

test('航区只读取自身已放置的世界坐标，兼容旧归属字段和零坐标', () => {
  const world = { name: '王庭世界', region_id: 'wangting', owner_name: '王庭航区', position: [-3.86, .41] }
  const records = [
    world, { ...world, position: null }, { ...world, position: [0, NaN] },
    { ...world, name: '原点', position: [0, 0], owner_name: '', district_name: '王庭航区' },
    { ...world, region_id: 'yinhang' }, { ...world, owner_name: '另一航区' },
  ]
  assert.deepEqual(districtWorlds(records, 'wangting', '王庭航区'), [
    { name: '王庭世界', x: -3.86, z: .41 }, { name: '原点', x: 0, z: 0 },
  ])
  assert.deepEqual(districtWorlds([], 'wangting', '王庭航区'), [])
  const placed = placedWorlds([...records, { ...world, position: [1, 2, Infinity] }], 'wangting', '王庭航区')
  assert.equal(placed.length, 2)
  assert.equal(placed[0], world)
  assert.equal(placed[1], records[3])
})

test('区内镜头只投影近裁面前的线段，拉远可见完整外棱', () => {
  const region = STAR_REGIONS.find(r => r.id === 'wangting')
  const { space } = districtPlan(region.controlPoints, 357)[183]
  const model = prepareSpace(structuredClone(space))
  for (let i = 0; i < 24; i++) {
    const rotation = new Matrix4().makeRotationFromEuler(new Euler(Math.cos(i) * 1.5, i * Math.PI / 12, 0))
    const inner = wireframe(space, model, rotation, 190, 1)
    const outer = wireframe(space, model, rotation, 190, 0)
    const count = frame => frame.paths.join('').match(/M/g).length
    assert.ok(inner.distance > 0 && inner.distance < model.radius)
    assert.ok(count(inner) > 0 && count(inner) <= space.edges.length)
    assert.doesNotMatch(inner.paths.join(''), /NaN|Infinity|Z/)
    assert.equal(count(outer), space.edges.length)
  }
})

test('两千余个航区的平面编号、生成点与立体体积逐一对应，边界两侧都有有效的面', () => {
  let total = 0
  for (const { id, controlPoints } of STAR_REGIONS) {
    assert.ok(inside(labelPoint(controlPoints), controlPoints), id)
    const count = districtCount(id)
    const { cells } = partition(controlPoints, count)
    const plan = districtPlan(controlPoints, count)
    assert.equal(plan.length, count)
    const box = bounds(controlPoints)
    let area = 0
    for (const [i, cell] of plan.entries()) {
      const { x, z } = cells[i].point
      const { space } = plan[i]
      assert.equal(space.volume, cells[i].volume)
      const model = prepareSpace(space)
      const { pitch, yaw } = districtOrientation(model.center)
      const rotation = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, 0))
      const direction = new Vector3(0, 0, 1).applyMatrix4(rotation.clone().invert())
      assert.ok(direction.dot(model.center) > 0, id + '/' + i)
      const { distance, paths } = wireframe(space, model, rotation, 190, 1)
      assert.ok(distance > 0 && distance < model.edgeDistance(direction))
      assert.match(paths.join(''), /M/)
      assert.doesNotMatch(paths.join(''), /NaN|Infinity/)
      assert.ok(space.edges.length > 0)
      assert.ok(space.edges.every(({ a, b, left, right }) =>
        a !== b && left !== right && [left, right].every(face =>
          space.faces[face].vertices.includes(a) && space.faces[face].vertices.includes(b))))
      assert.deepEqual([cell.x, cell.y], [x, z])
      assert.ok(inside(cell, controlPoints) && inside(cell, cell.polygon), id + '/' + i)
      // 裁剪星区外沿前各凸多边形应拼满包围盒，顶点不能落入其他点的最近邻区域。
      let [a, b] = cell.polygon.at(-1)
      for (const [u, v] of cell.polygon) {
        const dist = (u - x) ** 2 + (v - z) ** 2
        assert.ok(plan.every(p => (u - p.x) ** 2 + (v - p.y) ** 2 >= dist - 1e-9))
        area += (a * v - b * u) / 2
        a = u
        b = v
      }
    }
    assert.ok(Math.abs(area - box.width * box.height) < 1e-8)
    total += plan.length
  }
  assert.equal(total, 2037)
})
