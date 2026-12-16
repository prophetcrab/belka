import assert from 'node:assert/strict'
import test from 'node:test'
import { Euler, Vector3 } from 'three'
import { STAR_REGIONS } from '../src/data/starRegions.ts'
import { PLANET_TYPES, STAR_TYPES } from '../src/data/worldOptions.ts'
import { partition } from '../src/galaxy/wangting/partition.ts'
import { projectDistrict } from '../src/pages/administration/districtCamera.ts'
import { bodyInfo, chartSystem, oblique, overhead, systemChart } from '../src/pages/administration/systemChart.ts'
import { districtSpace, districtWorlds, prepareSpace } from '../src/pages/administration/districtSpace.ts'
import {
  onChord, pickChord, projectWorld, suggestedChord, worldPoint,
} from '../src/pages/regionEditor/positionInDistrict.ts'
import {
  layoutSystem, planetStyle, satelliteSystem, systemOverview, systemPositions,
} from '../src/pages/regionEditor/system/layout.ts'
import {
  beltPosition, bodyStats, bodyTypeLabel, diameterKm, minerals, previewRadius, structures,
} from '../src/pages/regionEditor/system/appearance.ts'
import { beltRocks } from '../src/pages/regionEditor/system/belts.ts'
import { stationParts } from '../src/pages/regionEditor/system/station.ts'
import { groupWorlds, worldRecord } from '../src/pages/regionEditor/editorData.ts'
import { affiliationLabel, affiliationParts, affiliationTree } from '../src/pages/regionEditor/affiliations.ts'
import { emptyBelt, emptyPlanet, emptySatellite, emptyWorld, removePlanet, royalWorld, samplePlanets } from '../src/pages/regionEditor/worldDraft.ts'

const { controlPoints } = STAR_REGIONS.find(r => r.id === 'wangting')
const space = districtSpace(partition(controlPoints, 357).cells[183])
const model = prepareSpace(space)

test('行星和卫星共用属性格式，保留零人口，首条轨道内的带区标为恒星外围', () => {
  const info = { diameter: '1300', population: '0', magicDensity: '28000' }
  const rows = [['直径', '1300 km'], ['人口', '0'], ['魔力浓度', '28000 mu']]
  assert.deepEqual(bodyStats({ ...emptyPlanet(), ...info }), rows)
  assert.deepEqual(bodyStats({ ...emptySatellite(), ...info }), rows)
  assert.deepEqual(bodyStats(emptySatellite()), [])
  assert.equal(beltPosition(0), '恒星外围')
  assert.equal(beltPosition(6), '第 6 轨道外')
})

test('星系全景保留主轨道和带区，行星局部图按原编号读取卫星和同心建筑群', () => {
  const planets = Array.from({ length: 13 }, emptyPlanet)
  planets[4] = royalWorld()
  planets[4].satellites.push({ ...emptySatellite(), name: '索斯', diameter: '1300' })
  planets[7].satellites = Array.from({ length: 32 }, emptySatellite)
  const world = { ...emptyWorld(), planets, belts: [6, 12].map(after => ({ ...emptyBelt(13), after })) }
  const overview = chartSystem(world, null)
  assert.equal(overview.bodies.length, 16)
  assert.equal(overview.bodies.filter(b => b.kind === 'belt').length, 2)
  assert.equal(bodyInfo(world, overview.bodies.find(b => b.id === 'p4')), planets[4])
  assert.equal(chartSystem(world, 7).bodies.length, 33)
  const local = chartSystem(world, 4)
  assert.deepEqual(local.bodies.map(b => b.id), ['p4', 'p4m0', 'p4m1'])
  assert.equal(bodyInfo(world, local.bodies[2]), planets[4].satellites[1])
  const view = { ...oblique, zoom: 1, x: 0, y: 0 }
  const { entries } = systemChart(local, view, 690, 480, '', true)
  const [host, orbit] = entries
  assert.ok(orbit.rings.inner > host.radius && orbit.rings.outer > orbit.rings.inner)
  assert.ok(entries.every(e => e.label))
  assert.equal(orbit.x, host.x)
  assert.equal(orbit.y, host.y)
})

test('星系图标注、拾取点与运动中的正交模型在旋转、俯视和缩放平移后保持对齐', () => {
  const system = chartSystem({ ...emptyWorld(), planets: samplePlanets() }, null)
  for (const view of [
    { ...oblique, zoom: 1, x: 0, y: 0 }, { ...overhead, yaw: 2.1, zoom: 1.6, x: .07, y: -.12 },
  ]) {
    const elapsed = 23.5
    const positions = systemPositions(system, elapsed)
    const frame = systemChart(system, view, 940, 610, 's0', false, elapsed)
    assert.deepEqual(frame.entries.filter(e => e.label).map(e => e.body.id), ['s0'])
    for (const { body, x, y } of frame.entries) {
      const point = positions.get(body.id)
      const p = new Vector3(point.x * frame.scale, 0, point.z * frame.scale)
        .applyEuler(new Euler(view.pitch, view.yaw, 0))
      assert.ok(Math.hypot(x - frame.cx - p.x, y - frame.cy + p.y) < 1e-7)
    }
  }
})

test('公转时保留轨道半径，内圈更快，母星和同心建筑群不绕原点漂移', () => {
  const host = royalWorld()
  host.satellites.push({ ...emptySatellite(), name: '索斯' })
  const world = { ...emptyWorld(), planets: [host, ...samplePlanets()], belts: [emptyBelt(5)] }
  const view = { ...oblique, zoom: 1, x: 0, y: 0 }
  for (const parent of [null, 0]) {
    const system = chartSystem(world, parent)
    const at = seconds => systemChart(system, view, 940, 610, '', true, seconds)
    const start = at(0), later = at(9)
    assert.deepEqual(at(9), later)
    for (const [i, entry] of later.entries.entries()) {
      const before = start.entries[i]
      const { orbit, phase, x, y, body } = entry
      assert.ok(Math.abs(Math.hypot(x - later.cx, (y - later.cy) / later.tilt) - orbit) < 1e-7)
      if (!orbit || body.belt) assert.deepEqual([x, y], [before.x, before.y])
      else {
        assert.ok(phase > before.phase)
        assert.ok(Math.hypot(x - before.x, y - before.y) > 1)
      }
    }
    if (parent === null) assert.ok(system.bodies[1].speed > system.bodies.at(-1).speed)
  }
})

test('星系全景中小行星仍可辨识，压缩后的半径保留直径差异', () => {
  const planets = ['1400', '5500', '12800', '52000'].map(diameter => ({ ...emptyPlanet(), diameter }))
  const world = { ...emptyWorld(), planets: [...planets, ...Array.from({ length: 12 }, emptyPlanet)] }
  const view = { ...oblique, zoom: 1, x: 0, y: 0 }
  const { entries } = systemChart(chartSystem(world, null), view, 690, 480, '', true)
  const [sun, a, b, c, d] = entries.map(e => e.radius)
  assert.ok(a >= 6 && a < b && b < c && c < d && d < sun)
})

test('归属树合并国家、已存资料与草稿，保留同名分支和各层级的选择', () => {
  const path = '贝尔卡帝国-王庭-维多利亚公爵'
  const world = { ...emptyWorld(), name: '贝尔卡星系', affiliation: '贝尔卡帝国' }
  const planet = { ...emptyPlanet(), affiliation: '贝尔卡帝国-王庭' }
  const moon = {
    ...emptySatellite(), name: '索斯', type: '都市', cityType: '都市世界',
    affiliation: path, cities: [{ affiliation: path + '-甲城' }],
  }
  planet.satellites.push(moon)
  world.planets.push(planet)
  const saved = groupWorlds([worldRecord('wangting/王庭航区', world)])
  const draft = { ...world, affiliation: '娜迦帝国-王庭', planets: [{ ...planet, cities: [{ affiliation: '独立领地' }] }] }
  const nations = ['贝尔卡帝国', '娜迦帝国'].map(name => ({ name }))
  const roots = affiliationTree({ nations, worlds: saved }, draft)
  assert.deepEqual(roots.map(node => node.name), ['贝尔卡帝国', '娜迦帝国', '独立领地'])
  assert.equal(roots[0].children.length, 1)
  const court = roots[0].children[0]
  assert.equal(court.path, '贝尔卡帝国-王庭')
  assert.deepEqual(court.children.map(node => node.path), [path])
  assert.equal(court.children[0].children[0].path, path + '-甲城')
  assert.equal(roots[1].children[0].path, '娜迦帝国-王庭')
  assert.deepEqual(roots[1].children[0].children, [])
  assert.deepEqual(affiliationParts(''), [])
  assert.equal(affiliationLabel('贝尔卡帝国 - 王庭 - 维多利亚公爵'), '贝尔卡帝国 › 王庭 › 维多利亚公爵')
  assert.equal(saved['wangting/王庭航区'][0].planets[0].satellites[0].affiliation, path)
  const sos = layoutSystem(world).bodies.find(b => b.kind === 'moon')
  assert.equal(bodyTypeLabel(sos.type, sos.cityType), '都市世界')
  assert.equal(bodyTypeLabel('王庭世界', '都市世界'), '王庭世界')
})

function lensFor(interior, yaw = -.58) {
  return projectDistrict(space, model, { yaw, pitch: .5, zoom: 1, interior, x: 0, y: 0 },
    { width: 900, height: 570, originX: 0, originY: 0, progress: 1 }).lens
}

test('正交和区内透视下，调整纵深保留屏幕落点，旋转后能重新拾取世界', () => {
  for (const interior of [0, .5, 1]) {
    const lens = lensFor(interior)
    const x = lens.x + 20, y = lens.y - 20
    const chord = pickChord(lens, x, y)
    assert.ok(chord)
    const near = onChord(chord, .2), far = onChord(chord, .8)
    assert.notDeepEqual(near, far)
    for (const point of [near, far]) {
      const { left, top } = projectWorld(lens, point)
      assert.ok(Math.hypot(left - x, top - y) < 1e-7)
      const rotated = lensFor(0, 1.8)
      const next = projectWorld(rotated, point)
      const cut = pickChord(rotated, next.left, next.top)
      const ratio = cut.front.distanceTo({ x: point[0], y: point[1], z: point[2] }) / cut.front.distanceTo(cut.back)
      assert.ok(ratio > 0 && ratio < 1)
    }
  }
  assert.equal(pickChord(lensFor(0), -1e5, -1e5), undefined)
})

test('连续新建时默认位置避开已有标记，旧平面记录保留 XZ 坐标', () => {
  const lens = lensFor(0)
  const first = onChord(suggestedChord(lens, []), .5)
  const second = onChord(suggestedChord(lens, [first]), .5)
  assert.notDeepEqual(first, second)
  const [x, y, z] = first
  const legacy = worldPoint(model, [x, z])
  assert.deepEqual([legacy[0], legacy[2]], [x, z])
  assert.ok(Number.isFinite(legacy[1]))
  assert.deepEqual(worldPoint(model, first), first)
  const owner = { region_id: 'wangting', owner_name: '王庭航区' }
  assert.deepEqual(districtWorlds([
    { ...owner, name: '甲', position: [x, z] },
    { ...owner, name: '乙', position: first },
  ], owner.region_id, owner.owner_name), [{ name: '甲', x, z }, { name: '乙', x, y, z }])
})

test('示例星系按需添加，两种预览共用同一轨道和卫星所属关系', () => {
  const world = emptyWorld()
  assert.equal(layoutSystem(world).bodies.length, 1)
  const planets = samplePlanets()
  const system = layoutSystem({ ...world, planets })
  assert.equal(world.planets.length, 0)
  assert.equal(system.bodies.length, 6)
  const moon = system.bodies.find(b => b.kind === 'moon')
  assert.equal(moon.parent, 1)
  const positions = systemPositions(system, 0)
  const firstMoon = positions.get(moon.id)
  for (const time of [0, 1, 100]) {
    const pos = systemPositions(system, time, positions)
    assert.equal(pos.get(moon.id), firstMoon)
    assert.deepEqual(pos, systemPositions(system, time))
    const p = pos.get('p1'), m = pos.get(moon.id)
    assert.ok(Math.abs(Math.hypot(m.x - p.x, m.z - p.z) - moon.orbit) < 1e-9)
  }
})

test('大型星系分层取景，行星、带区和卫星编号在切换后仍指向原记录', () => {
  const world = emptyWorld()
  assert.equal(systemOverview(world), undefined)
  world.planets = [1, 0, 1, 2, 2, 3, 24, 32, 2, 18, 1, 14, 4].map(count => ({
    ...emptyPlanet(), type: count >= 14 ? '气态' : '岩石',
    satellites: Array.from({ length: count }, () => emptySatellite()),
  }))
  world.belts = [emptyBelt(6), emptyBelt(12)]
  const system = layoutSystem(world)
  const overview = systemOverview(world)
  assert.equal(system.bodies.length, 120)
  assert.equal(overview.bodies.length, 16)
  assert.ok(overview.extent < system.extent)
  assert.deepEqual(overview.bodies.map(b => b.id), system.bodies.filter(b => b.kind !== 'moon').map(b => b.id))
  assert.equal(satelliteSystem(system, 1), undefined)
  const local = satelliteSystem(system, 7)
  assert.equal(local.bodies.length, 33)
  const pos = systemPositions(local, 210)
  assert.deepEqual(pos.get('p7'), { x: 0, z: 0 })
  for (const moon of local.bodies.slice(1)) {
    assert.equal(moon.parent, 7)
    const point = pos.get(moon.id)
    assert.ok(Math.abs(Math.hypot(point.x, point.z) - moon.orbit) < 1e-9)
    assert.ok(moon.orbit + moon.radius < local.extent)
  }
  assert.ok(system.bodies.find(b => b.id === 'p7').orbit > 0)
})

test('每种行星都映射到独立材质，多恒星、特殊天体和轨道边界均有效', () => {
  assert.equal(new Set(PLANET_TYPES.map(t => planetStyle[t].material)).size, PLANET_TYPES.length)
  const planets = PLANET_TYPES.map(type => ({ ...emptyPlanet(), type }))
  for (const type of STAR_TYPES) {
    const stars = [{ type }, { type: 'WD' }, { type: 'NS' }, { type: 'BH' }]
    const { bodies, extent } = layoutSystem({ ...emptyWorld(), stars, planets })
    assert.equal(bodies.length, planets.length + stars.length)
    assert.equal(new Set(bodies.map(b => b.id)).size, bodies.length)
    let previous = 0
    for (const body of bodies) {
      assert.ok(body.radius > 0 && body.orbit + body.radius < extent)
      if (body.kind === 'planet') assert.ok(body.orbit - body.radius > previous)
      previous = body.orbit + body.radius
    }
  }
})

test('不同单位和极端直径压缩到可辨识的尺寸，无有效数值时沿用类型尺寸', () => {
  assert.equal(diameterKm('12,742 km'), 12742)
  assert.ok(Math.abs(diameterKm('１.３９万公里') - 13900) < 1e-8)
  assert.equal(diameterKm('850 米'), .85)
  for (const value of ['', '未知', '-1', '0', '1e999', '300 秒']) {
    assert.equal(previewRadius('planet', value, .39), .39)
  }
  for (const kind of ['star', 'planet', 'moon']) {
    const sizes = ['100', '12000', '500000', '2亿'].map(n => previewRadius(kind, n, 0))
    assert.ok(sizes[0] >= .08 && sizes.at(-1) <= 1.1)
    assert.ok(sizes.slice(1).every((x, i) => x > sizes[i]))
  }
  const world = emptyWorld()
  world.stars[0].diameter = '1亿'
  world.planets = samplePlanets()
  world.planets[0].diameter = '0.1'
  world.planets[1].diameter = '100000'
  world.planets[1].satellites[0].diameter = '1500'
  const { bodies } = layoutSystem(world)
  assert.ok(bodies[1].radius >= .24 && bodies[1].radius < bodies[2].radius)
  assert.ok(bodies[3].radius < bodies[2].radius)
})

test('多条带按轨道留空，删除内侧行星同步移动带区，存取往返保留位置', () => {
  const world = { ...emptyWorld(), name: '甲', planets: samplePlanets(),
    belts: [0, 2, 2, 4].map(after => ({ ...emptyBelt(4), after })) }
  const { bodies } = layoutSystem(world)
  const rows = bodies.filter(body => body.kind !== 'moon')
  assert.deepEqual(rows.map(b => b.id), ['s0', 'b0', 'p0', 'p1', 'b1', 'b2', 'p2', 'p3', 'b3'])
  rows.slice(1).forEach((b, i) => assert.ok(b.orbit - b.radius > rows[i].orbit + rows[i].radius))
  const changed = { ...world, ...removePlanet(world, 1) }
  const saved = groupWorlds([worldRecord('r/d', changed)])['r/d'][0]
  assert.deepEqual(saved.belts.map(b => b.after), [0, 1, 1, 3])
  assert.equal(layoutSystem(saved).bodies.filter(b => b.belt).length, 4)
  assert.deepEqual(groupWorlds([{ region_id: 'r', owner_name: 'd' }])['r/d'][0].belts, [])
})

test('各类小行星带共用可重现的碎石坐标，调高密度只追加碎石', () => {
  for (const material of Object.keys(minerals)) {
    const build = density => layoutSystem({ ...emptyWorld(), belts: [{ ...emptyBelt(0), material, density }] }).bodies[1]
    const belt = build(10)
    const sparse = beltRocks(belt), dense = beltRocks(build(90))
    assert.ok(dense.length > sparse.length)
    assert.deepEqual(dense.slice(0, sparse.length), sparse)
    for (const r of dense) {
      assert.ok(minerals[material].includes(r.color))
      assert.ok(Math.abs(Math.hypot(r.x, r.z) - belt.orbit) <= belt.radius)
    }
  }
})

test('六类构造体支持行星与卫星槽，近景生成有效的立体模块和灯光', () => {
  for (const structure of Object.keys(structures)) {
    const station = { ...emptyPlanet(), type: '人工构造体', structure }
    const { bodies } = layoutSystem({ ...emptyWorld(), planets: [{ ...station, satellites: [station] }] })
    assert.equal(bodies[1].structure, structure)
    assert.equal(bodies[2].structure, structure)
    const batches = stationParts(structure, true)
    assert.ok(batches.some(b => b.lit) && batches.some(b => !b.lit))
    const pieces = batches.flatMap(b => b.parts)
    assert.ok(pieces.length > stationParts(structure, false).flatMap(b => b.parts).length)
    assert.ok(pieces.every(p => p.matrix.elements.every(Number.isFinite) && p.matrix.determinant() > 0))
  }
})
