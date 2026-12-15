import assert from 'node:assert/strict'
import test from 'node:test'
import { armAngle, DISK_WIDTH, KIND, LIGHT_YEARS_PER_UNIT, getCatalogue, makeCatalogue } from '../src/galaxy/starField.ts'
import { MAX_DPR, resolutionLimit } from '../src/galaxy/resolution.ts'
import { pickStar } from '../src/galaxy/stellar.ts'
import { makeSystems, SYSTEM } from '../src/galaxy/stellarSystems.ts'
import { gasDensity, createGasVolume, RESOLUTION } from '../src/galaxy/gasVolume.ts'
import { association, getSky, tide } from '../src/galaxy/skyField.ts'

const { position, color, size, kind } = getCatalogue()

test('首页与编辑器复用星表，重新生成也能复现相同坐标与光度', () => {
  assert.equal(getCatalogue(), getCatalogue())
  assert.deepEqual(makeCatalogue(), getCatalogue())
})

test('各缓冲区对齐，所有星体均在设定的坐标范围内', () => {
  assert.equal(position.length, size.length * 3)
  assert.equal(color.length, position.length)
  assert.equal(kind.length, size.length)
  assert.ok(size.every(d => Number.isFinite(d) && d > 0))
  assert.ok(color.every(c => Number.isFinite(c) && c >= 0))
  assert.ok(position.every(v => Math.abs(v) < DISK_WIDTH / 2))
})

test('盘面具有厚度，中心 0.25 单位内的粒子占比不超过 5%', () => {
  let central = 0, above = 0, below = 0
  for (let i = 0; i < position.length; i += 3) {
    if (Math.hypot(position[i], position[i+2]) < 0.25) central++
    if (position[i+1] > 0.02) above++
    if (position[i+1] < -0.02) below++
  }
  assert.ok(central / size.length < 0.05)
  assert.ok(Math.min(above, below) > size.length * 0.3)
})

test('两条主臂从内到外均有密度对比，同时保留臂间星群', () => {
  assert.equal(DISK_WIDTH * LIGHT_YEARS_PER_UNIT, 500_000)
  // 沿着实际螺旋相位测量，比较主臂及左右各偏转 45° 的等宽扇区。
  for (const arm of [0, 2]) {
    const bands = Array.from({ length: 3 }, () => ({ ridge: 0, between: 0 }))
    for (let i = 0; i < kind.length; i++) {
      if (kind[i] !== KIND.star) continue
      const x = position[3*i], z = position[3*i+2]
      const r = Math.hypot(x, z)
      const band = bands[Math.floor((r - 1.5) / 2)]
      if (!band) continue
      const delta = Math.atan2(z, x) - armAngle(arm, r)
      const angle = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)))
      if (angle < 0.28) band.ridge++
      if (Math.abs(angle - Math.PI / 4) < 0.28) band.between++
    }
    for (const { ridge, between } of bands) {
      const contrast = ridge / (between / 2)
      assert.ok(contrast > 1.2 && contrast < 2.4, `主臂 ${arm} 的相对密度为 ${contrast}`)
    }
  }
})

test('外盘亮星轮廓随方位起伏，最外层仍有离散亮星', () => {
  const sectors = Array.from({ length: 32 }, () => [])
  let distant = 0
  for (let i = 0; i < kind.length; i++) {
    if (kind[i] !== KIND.star) continue
    const x = position[3*i], z = position[3*i+2]
    const r = Math.hypot(x, z)
    // 用绿通道亮度乘点面积估计可见星光，排除微弱星晕。
    if (r < 5.5 || color[3*i+1] * size[i] ** 2 < 0.07) continue
    const turn = Math.atan2(z, x) / (2 * Math.PI)
    sectors[Math.floor((turn - Math.floor(turn)) * sectors.length)].push(r)
    if (r > 8) distant++
  }
  // 取高分位半径，避免单颗离群亮星决定整个扇区的外缘。
  const radii = sectors.map(s => s.sort((a, b) => a - b)[Math.floor(s.length * 0.94)])
  assert.ok(Math.max(...radii) - Math.min(...radii) > 0.9)
  assert.ok(distant > 100)
})

test('星云种类齐全，发射云、反射云和行星状星云均有对应的中心光源', () => {
  const count = new Map(Object.values(KIND).map(k => [k, 0]))
  for (let i = 0; i < kind.length; i++) {
    const k = kind[i]
    assert.ok(count.has(k))
    count.set(k, count.get(k) + 1)
    if (![KIND.hii, KIND.reflection, KIND.planetary].includes(k)) continue
    assert.equal(kind[i-1], KIND.star)
    assert.deepEqual(position.slice(3*i, 3*i+3), position.slice(3*i-3, 3*i))
    assert.ok(color[3*i-1] > color[3*i-3])
    if (k === KIND.hii) assert.ok(color[3*i] > color[3*i+2])
    if (k === KIND.reflection) assert.ok(color[3*i] < color[3*i+2])
  }
  for (const n of count.values()) assert.ok(n > 0)
  assert.ok(count.get(KIND.beacon) / kind.length < 0.001)
})

test('老年星族不生成短寿命的大质量热星，年轻星协保留冷热超巨星', () => {
  function ids(pop) {
    const seen = new Set()
    for (let i = 0; i < 10000; i++) seen.add(pickStar[pop](i / 10000).id)
    return seen
  }
  for (const pop of ['bulge', 'thick', 'halo']) {
    const classes = ids(pop)
    for (const id of ['O', 'B', 'BSG', 'RSG']) assert.ok(!classes.has(id))
    assert.ok(classes.has('RG') && classes.has('WD'))
  }
  const young = ids('young')
  assert.ok(young.has('BSG') && young.has('RSG'))
  assert.deepEqual(ids('ionizing'), new Set(['O','BSG']))
  assert.deepEqual(ids('illuminating'), new Set(['A','B']))
  assert.deepEqual(ids('stellarCore'), new Set(['CSPN']))
})

test('特殊天体保留五种形态、总量稀少，分布可复现', () => {
  const systems = makeSystems()
  assert.deepEqual(systems, makeSystems(makeCatalogue()))
  const { position: p, axis, params } = systems
  const count = new Map(Object.values(SYSTEM).map(id => [id, 0]))
  assert.equal(p.length, axis.length)
  assert.equal(p.length / 3, params.length / 4)
  for (let i = 0; i < p.length / 3; i++) {
    const [kind, diameter, phase, gain] = params.slice(i * 4, i * 4 + 4)
    assert.ok(count.has(kind))
    count.set(kind, count.get(kind) + 1)
    assert.ok(diameter > 0 && gain > 0 && Number.isFinite(phase))
    assert.ok(Math.abs(Math.hypot(...axis.slice(3*i, 3*i+3)) - 1) < 1e-6)
    const [x, y, z] = p.slice(3*i, 3*i+3)
    assert.ok(Math.hypot(x, z) >= 2.35 && Math.hypot(x, z) <= 7.6 && Math.abs(y) < 0.4)
  }
  assert.equal(count.get(SYSTEM.wolfRayet), 1)
  assert.equal(count.get(SYSTEM.protostar), 3)
  assert.equal(count.get(SYSTEM.pulsar), 2)
  assert.equal(count.get(SYSTEM.binary), 3)
  assert.equal(count.get(SYSTEM.blackHole), 1)
})

test('特殊天体在盘面上有局部聚集也有孤立个体', () => {
  const { position: p } = makeSystems()
  const nearest = []
  for (let i = 0; i < p.length; i += 3) {
    let distance = Infinity
    for (let j = 0; j < p.length; j += 3) {
      if (i !== j) distance = Math.min(distance, Math.hypot(p[i] - p[j], p[i + 2] - p[j + 2]))
    }
    nearest.push(distance)
  }
  assert.ok(nearest.every(d => d >= 0.42))
  assert.ok(nearest.filter(d => d < 1.1).length >= nearest.length / 2)
  assert.ok(nearest.some(d => d > 2))
})

test('风泡与电离源同心、脉冲星位于超新星遗迹内、原恒星落在反射云边缘', () => {
  const systems = makeSystems()
  const hosts = new Map([
    [SYSTEM.wolfRayet, KIND.hii], [SYSTEM.pulsar, KIND.remnant], [SYSTEM.protostar, KIND.reflection],
  ])
  for (let i = 0; i < systems.params.length / 4; i++) {
    const type = systems.params[4*i]
    const host = hosts.get(type)
    if (host === undefined) continue
    const [x, y, z] = systems.position.slice(3*i, 3*i+3)
    let matched = false
    for (let j = kind.indexOf(host); j >= 0; j = kind.indexOf(host, j+1)) {
      const radius = Math.hypot(position[3*j] - x, position[3*j+2] - z)
      const expected = type === SYSTEM.protostar ? size[j] * 1.6 / 96 : 0
      if (position[3*j+1] === y && Math.abs(radius - expected) < 1e-6) matched = true
    }
    assert.ok(matched)
  }
})

test('气体体素随三个方向变化，纹理独立分配并复用 CPU 密度场', () => {
  const a = createGasVolume(), b = createGasVolume()
  assert.notEqual(a, b)
  const data = gasDensity(), n = RESOLUTION
  assert.equal(a.image.data, data)
  assert.equal(b.image.data, data)
  assert.equal(a.image.depth, n)
  assert.equal(data.length, n ** 3)
  for (const stride of [1, n, n*n]) {
    let delta = 0, seam = 0
    for (let i = 0; i < data.length; i++) {
      if (Math.floor(i / stride) % n !== 0) continue
      delta += Math.abs(data[i] - data[i + stride])
      seam += Math.abs(data[i] - data[i + (n-1) * stride])
    }
    assert.ok(delta > n*n && seam > 0.5 * delta && seam < 2 * delta)
  }
  a.dispose()
  b.dispose()
})

test('深空星表可复用，所有天体均在相机轨道之外，并保留五个大型伴星系', () => {
  const { stars, galaxies } = getSky()
  assert.equal(stars, getSky().stars)
  assert.equal(galaxies, getSky().galaxies)
  let companions = 0, nearby = 0, distant = 0
  for (const sky of [stars, galaxies]) {
    assert.equal(sky.position.length, sky.shape.length)
    assert.equal(sky.position.length, sky.color.length)
    assert.ok(sky.color.every(v => v > 0 && Number.isFinite(v)))
    for (let j = 0; j < sky.position.length; j += 3) {
      const d = Math.hypot(sky.position[j], sky.position[j+1], sky.position[j+2])
      // 轨道半径至多 40，视锥远裁剪面距离为 1000。
      assert.ok(d > 40 && d + 40 < 1000)
      const diameter = sky.shape[j], ratio = sky.shape[j+2]
      assert.ok(diameter > 0 && Number.isFinite(sky.shape[j+1]))
      assert.ok(sky === stars ? ratio === 0 : ratio > 0 && ratio <= 1)
      if (ratio > 0 && diameter >= 0.08) companions++
      if (ratio === 0 && d < 200) nearby++
      if (ratio === 0 && d > 500) distant++
    }
  }
  assert.equal(companions, 5)
  assert.ok(nearby > 0 && distant > 0)
})

test('潮汐尾与一座伴星系对齐，每处电离结内都有同深度的蓝星群', () => {
  const { galaxies, stars } = getSky()
  const [cx, cy, cz] = tide.center
  const close = (a, b) => Math.abs(a - b) < 0.0001
  assert.ok(galaxies.position.some((x, i, pos) =>
    i % 3 === 0 && close(x, cx) && close(pos[i+1], cy) && close(pos[i+2], cz)))
  for (const [x, y, r] of tide.nurseries) {
    let young = 0
    for (let i = 0; i < stars.position.length; i += 3) {
      if (!close(stars.position[i+2], cz) || stars.color[i+2] <= stars.color[i]) continue
      const dx = (stars.position[i] - cx) / -cz - x
      const dy = (stars.position[i+1] - cy) / -cz - y
      if (Math.hypot(dx, dy) < r) young++
    }
    assert.ok(young > 10)
  }
})

test('风蚀空腔内有明亮的蓝白星，星协集中在云壁以内', () => {
  const { position, color } = getSky().stars
  const [x, y, z] = association
  let members = 0, hot = 0
  for (let i = 0; i < position.length; i += 3) {
    if (Math.hypot(position[i] - x, position[i+1] - y, position[i+2] - z) > 0.05 * -z) continue
    members++
    if (color[i+2] > color[i] && color[i+2] > 0.7) hot++
  }
  assert.ok(members >= 40 && hot >= 3)
})

test('持续低帧率降分辨率，流畅后恢复，窄屏保留 1 倍像素比', () => {
  assert.ok(resolutionLimit(MAX_DPR, 1.5, 900, 24) < 1.5)
  assert.equal(resolutionLimit(0.8, 0.8, 1000, 20), 0.8)
  assert.equal(resolutionLimit(1, 1, 390, 20), 1)
  assert.equal(resolutionLimit(1.3, 1.3, 900, 48), 1.3)
  assert.ok(resolutionLimit(0.8, 0.8, 900, 60) > 0.8)
  assert.equal(resolutionLimit(MAX_DPR, 1, 900, 90), MAX_DPR)
})
