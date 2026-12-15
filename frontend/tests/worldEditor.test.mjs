import assert from 'node:assert/strict'
import test from 'node:test'
import { STAR_REGIONS } from '../src/data/starRegions.ts'
import { PLANET_TYPES, STAR_TYPES } from '../src/data/worldOptions.ts'
import { partition } from '../src/galaxy/wangting/partition.ts'
import { projectDistrict } from '../src/pages/administration/districtCamera.ts'
import { districtSpace, districtWorlds, prepareSpace } from '../src/pages/administration/districtSpace.ts'
import {
  onChord, pickChord, projectWorld, suggestedChord, worldPoint,
} from '../src/pages/regionEditor/positionInDistrict.ts'
import { layoutSystem, planetStyle, systemPositions } from '../src/pages/regionEditor/system/layout.ts'
import { diameterKm, minerals, previewRadius, structures } from '../src/pages/regionEditor/system/appearance.ts'
import { beltRocks } from '../src/pages/regionEditor/system/belts.ts'
import { stationParts } from '../src/pages/regionEditor/system/station.ts'
import { groupWorlds, worldRecord } from '../src/pages/regionEditor/editorData.ts'
import { emptyBelt, emptyPlanet, emptyWorld, removePlanet, samplePlanets } from '../src/pages/regionEditor/worldDraft.ts'

const { controlPoints } = STAR_REGIONS.find(r => r.id === 'wangting')
const space = districtSpace(partition(controlPoints, 357).cells[183])
const model = prepareSpace(space)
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
