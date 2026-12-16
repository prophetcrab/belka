import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { royalModels } from '../src/assets/urls.ts'
import { fortressRadius, fortressSites, orbitParts, royalRadii } from '../src/data/royalModels.ts'
import { FORTRESS_WORLD, PLANET_TYPES } from '../src/data/worldOptions.ts'
import { groupWorlds, worldRecord } from '../src/pages/regionEditor/editorData.ts'
import { emptyPlanet, emptySatellite, emptyWorld, isBlankPlanet, royalWorld } from '../src/pages/regionEditor/worldDraft.ts'
import { layoutSystem, minPixels, royalPair, systemPositions } from '../src/pages/regionEditor/system/layout.ts'

test('只有空白轨道允许套用王庭预设，资料往返保留一颗主星和一颗组合卫星', () => {
  assert.ok(isBlankPlanet(emptyPlanet()))
  for (const patch of [{ name: '甲' }, { type: '冰' }, { satellites: [emptySatellite()] }, { diameter: '1' }]) {
    assert.ok(!isBlankPlanet({ ...emptyPlanet(), ...patch }))
  }
  const planet = royalWorld()
  const world = { ...emptyWorld(), name: '贝尔卡星系', planets: [planet] }
  const key = 'wangting/王庭航区'
  assert.deepEqual(groupWorlds([worldRecord(key, world)])[key][0], world)
  assert.equal(planet.diameter, '12800')
  assert.equal(planet.satellites.length, 1)
  assert.equal(planet.satellites[0].diameter, '280000')
})

test('环系始终与主星同心，普通卫星无论插入顺序都在环外，切换比例不改变轨道', () => {
  for (const first of [true, false]) {
    const planet = royalWorld()
    planet.satellites.splice(first ? 0 : 1, 0, emptySatellite())
    const system = layoutSystem({ ...emptyWorld(), planets: [emptyPlanet(), planet, emptyPlanet()] })
    const primary = system.bodies.find(b => b.id === 'p1')
    const [host, orbit] = royalPair(system, primary)
    const moon = system.bodies.find(b => b.kind === 'moon' && b !== orbit)
    assert.equal(host, primary)
    assert.deepEqual(royalPair(system, orbit), [host, orbit])
    assert.equal(royalPair(system, moon), undefined)
    assert.equal(royalPair(system, system.bodies[0]), undefined)
    assert.ok(moon.orbit - moon.radius > orbit.radius)
    assert.equal(orbit.orbit, 0)
    assert.equal(orbit.speed, 0)
    assert.ok(Math.abs(orbit.radius / host.radius - minPixels(orbit) / minPixels(host)) < 1e-8)
    assert.ok(Math.abs(orbit.sizeRatio - 140000 / 6800) < 1e-8)
    for (const t of [0, 1, 1234]) {
      const positions = systemPositions(system, t)
      assert.deepEqual(positions.get(host.id), positions.get(orbit.id))
      assert.ok(Number.isFinite(positions.get(orbit.id).x))
    }
  }
})

async function loadModel(url) {
  const bytes = await readFile(new URL(url))
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
  const root = scene.children[0]
  assert.deepEqual(root.position.toArray(), [0, 0, 0])
  root.traverse(node => {
    if (node.isInstancedMesh) {
      assert.equal(node.instanceColor.count, node.count)
      assert.ok(node.instanceMatrix.array.every(Number.isFinite))
    }
  })
  return root
}

test('森特姆斯的十二座城垣各连五座邻城，地表标注与模型同心对齐', async () => {
  const fort = await loadModel(royalModels.fortress)
  assert.equal(fort.name, '森特姆斯')
  assert.equal(fort.scale.x, fortressRadius)
  assert.equal(fort.scale.x * 2000, 8400)
  assert.ok(fort.getObjectByName('跨城铁路'))
  assert.ok(fort.getObjectByName('玄武岩高原'))
  const lights = fort.getObjectByName('十二城垣-deck-light')
  assert.equal(lights.count, 12)
  const sites = fortressSites.map(p => new Vector3(...p))
  assert.equal(sites.length, lights.count)
  const matrix = lights.matrix.clone()
  sites.forEach((point, i) => {
    assert.ok(Math.abs(point.length() - 1) < 1e-8)
    const neighbors = sites.filter(other => point !== other && point.dot(other) > .4)
    assert.equal(neighbors.length, 5)
    lights.getMatrixAt(i, matrix)
    assert.ok(point.distanceTo(new Vector3().setFromMatrixPosition(matrix).normalize()) < 1e-6)
  })
  assert.ok(PLANET_TYPES.includes(FORTRESS_WORLD))
  const planet = { ...emptyPlanet(), type: FORTRESS_WORLD, diameter: '8400', cities: [{ name: '长昼城' }] }
  const system = layoutSystem({ ...emptyWorld(), planets: [planet] })
  assert.equal(system.bodies[1].cities[0].name, '长昼城')
  assert.equal(royalPair(system, system.bodies[1]), undefined)
})

test('两个 GLB 可独立加载，保留千公里单位、命名建筑节点及主星净空', async () => {
  const globe = await loadModel(royalModels.planet)
  const orbit = await loadModel(royalModels.orbit)
  assert.ok(globe.getObjectByName('王庭宫城'))
  assert.ok(globe.getObjectByName('行星法阵'))
  assert.equal(globe.scale.x, royalRadii.sea)
  assert.deepEqual(orbit.children.map(child => child.name), [...orbitParts])
  const diameter = root => new Box3().setFromObject(root).getSize(new Vector3()).x
  assert.ok(Math.abs(diameter(globe) - 2 * royalRadii.city) < .02)
  assert.ok(Math.abs(diameter(orbit) - 2 * royalRadii.orbit) < 1)
  const scale = layoutSystem({ ...emptyWorld(), planets: [royalWorld()] }).bodies.at(-1).envelope
  for (const part of orbit.children) {
    assert.ok(part.children.length)
    for (const mesh of part.children) {
      const point = new Vector3()
      const matrix = mesh.matrixWorld.clone()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        matrix.premultiply(mesh.matrixWorld)
        const vertices = mesh.geometry.attributes.position
        for (let v = 0; v < vertices.count; v++) {
          const distance = point.fromBufferAttribute(vertices, v).applyMatrix4(matrix).length()
          assert.ok(distance > royalRadii.orbit / scale && distance <= royalRadii.orbit, part.name)
        }
      }
    }
  }
})
