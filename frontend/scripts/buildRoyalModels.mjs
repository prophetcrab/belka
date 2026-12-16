// 在 frontend 下运行 npm run models:royal。模型采用天体中心、Y 极轴，1 单位为 1,000 km。
import { mkdir, writeFile } from 'node:fs/promises'
import { Group, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'
import { around, assembly, pose } from './modelParts.mjs'
import { fortressWorld } from './fortressWorld.mjs'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { orbitParts, ringLayout, royalRadii } from '../src/data/royalModels.ts'
import { randomStream } from '../src/galaxy/starField.ts'

// Three 的二进制导出器在浏览器中用 FileReader 读取 Blob。
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const tau = Math.PI * 2
const random = randomStream(18039)
const ivory = '#f6e7c6', gold = '#e2a655', brass = '#976338', steel = '#415976'
const blue = '#16365a', dark = '#0c1e35', ice = '#8bdeff', light = '#fff0ab', cyan = '#46faff'

const origin = new Matrix4()
function globe() {
  const planet = new Group()
  planet.name = '贝尔卡主星'
  planet.scale.setScalar(royalRadii.sea)
  const base = new Mesh(new SphereGeometry(1, 160, 112),
    new MeshStandardMaterial({ color: dark, metalness: .28, roughness: .53 }))
  base.name = '行星本体'
  planet.add(base)
  // 分纬带铺设错缝街区，近景再叠加屋顶、窗带与城市光网。
  const blocks = []
  const rows = 88
  for (let i = 0; i < rows; i++) {
    const lat = Math.PI * ((i + .5) / rows - .5)
    const n = Math.max(8, Math.round(2 * rows * Math.cos(lat)))
    const offset = random()
    for (let j = 0; j < n; j++) {
      const a = tau * (j + offset) / n
      const frame = pose(0, 0, 0, Math.PI / 2 - lat, a)
      const hub = .5 + .25 * Math.sin(9 * a + 6 * lat) + .25 * Math.sin(17 * lat - 4 * a)
      blocks.push({ frame, hub, h: .004 + .009 * hub + .003 * random() })
    }
  }
  planet.add(assembly('层叠城区', add => {
    for (const { frame, hub, h } of blocks) {
      const colors = hub > .7 ? [ivory, '#dec69e', gold, '#ac9778']
        : hub > .56 ? [brass, '#806c54', '#977451'] : [blue, '#2c4866', '#1b304a', '#263e58', dark]
      add('box', colors[Math.floor(random() * colors.length)], frame, 0, 1, 0, .033, h * 2, .033)
    }
  }))
  const detail = assembly('宫廷细部', add => {
    for (const { frame, h, hub } of blocks) {
      add('box', hub > .56 ? brass : steel, frame, .006, 1 + h, .004, .012, .005, .018)
      if (random() > .34) add('box', hub > .46 ? light : ice, frame, -.009, 1.001 + h, 0,
        .0028, .002, .005 + .022 * random(), true)
    }
  })
  detail.userData.detail = true
  planet.add(detail)
  planet.add(assembly('行星法阵', add => {
    for (let i = 0; i < 6; i++) {
      const frame = pose(0, 0, 0, Math.PI / 2, Math.PI * i / 6)
      add('rail', gold, frame, 0, 0, 0, 1.017, 1, 1.017)
      add('rail', light, frame, 0, .009, 0, 1.016, .72, 1.016, true)
    }
    for (const lat of [-.54, -.27, 0, .27, .54]) {
      const r = Math.sqrt(1.017 ** 2 - lat ** 2)
      for (const s of [-1, 1]) add('rail', gold, origin, 0, lat + s * .008, 0, r, 1.5, r)
      add('rail', lat ? ice : light, origin, 0, lat, 0, r, 1.25, r, true)
    }
  }))
  // 同心宫城沿球面法线布置。最高尖顶不超过原生地表以上 400 km。
  planet.add(assembly('王庭宫城', add => {
    for (const lat of [-1.08, -.57, 0, .57, 1.08, Math.PI / 2, -Math.PI / 2]) {
      const count = Math.abs(lat) > 1.4 ? 1 : Math.abs(lat) > 1 ? 6 : 12
      for (let i = 0; i < count; i++) {
        const frame = pose(0, 0, 0, Math.PI / 2 - lat, tau * i / count)
        const r = i % 2 ? .068 : .11
        add('deck', blue, frame, 0, 1.009, 0, r, .019, r)
        add('hoop', gold, frame, 0, 1.02, 0, r, r, r)
        add('hoop', cyan, frame, 0, 1.021, 0, r * .58, r * .55, r * .58, true)
        add('hoop', gold, frame, 0, 1.021, 0, r * .9, r * .6, r * .9)
        add('deck', ivory, frame, 0, 1.022, 0, r * .42, .008, r * .42)
        add('tower', gold, frame, 0, 1.033, 0, .017, .022, .017)
        add('spire', light, frame, 0, 1.052, 0, .008, .02, .008, true)
        around(12, r * .77, 1.023, (base, j) => {
          base.premultiply(frame)
          const h = j % 3 ? .012 : .024
          add('box', j % 3 ? gold : ice, base, -r * .3, -.002, 0, r * .81, .002, .003, true)
          add('tower', j % 3 ? ivory : gold, base, 0, 0, 0, r * .105, h, r * .105)
          add('spire', light, base, 0, h / 2 + .004, 0, .004, .012, .004, true)
        })
      }
    }
  }))
  return planet
}

function starRing(name, radius, sectors, width) {
  return assembly(name, add => {
    const n = sectors * 12, step = radius * tau / n
    for (const sign of [-1, 1]) {
      const r = radius + sign * width * .54
      add('rail', gold, origin, 0, 0, 0, r, 4, r)
      add('rail', cyan, origin, 0, .013, 0, r, .8, r, true)
    }
    around(n, radius, 0, (base, i) => {
      add('box', dark, base, 0, 0, 0, width, .054, step * 1.04)
      add('box', i % 3 ? ivory : gold, base, 0, .028, 0, width * .88, .018, step * .84)
      add('box', blue, base, 0, .039, 0, width * .47, .008, step * .89)
      add('box', i % 6 ? ice : light, base, 0, .044, 0, width * .085, .003, step * .87, true)
      add('box', i % 3 ? steel : brass, base, 0, -.032, 0, width * .95, .018, step * .72)
      for (const s of [-1, 1]) {
        add('box', gold, base, s * width * .5, 0, 0, .012, .053, step * .81)
        add('box', light, base, s * (width * .5 + .007), 0, 0, .002, .009, step * .69, true)
      }
    })
    around(sectors, radius, 0, (base, i) => {
      const k = i % 3 ? .74 : 1
      add('deck', steel, base, 0, 0, 0, .116 * k, .107, .116 * k)
      add('deck', gold, base, 0, .057, 0, .104 * k, .014, .104 * k)
      add('deck', blue, base, 0, .069, 0, .089 * k, .016, .089 * k)
      add('hoop', ice, base, 0, .078, 0, .073 * k, .12, .073 * k, true)
      add('tower', ivory, base, 0, .111, 0, .043 * k, .084, .043 * k)
      add('spire', gold, base, 0, .15 + .079 * k, 0, .026, .16 * k, .026)
      add('gem', cyan, base, 0, .15 + .16 * k, 0, .011, .025, .011, true)
      add('spire', brass, base, 0, -.09, 0, .043, .135, .043, false, Math.PI)
      for (const s of [-1, 1]) {
        add('box', gold, base, s * .087 * k, 0, 0, .052, .115 * k, .08)
        add('box', ivory, base, s * .113 * k, 0, 0, .07, .044, .065)
        add('spire', light, base, s * .088 * k, .088, 0, .013, .1, .013, true)
      }
    })
  })
}

function heart() {
  const node = assembly(orbitParts[2], add => {
    add('gem', cyan, origin, 0, 0, 0, .126, .232, .126, true)
    add('gem', '#f4ffff', origin, 0, 0, 0, .043, .174, .164, true)
    for (const r of [.21, .28, .31]) {
      const frame = pose(0, 0, 0, Math.PI / 2, r === .21 ? .63 : 0)
      add('hoop', r === .28 ? ice : gold, frame, 0, 0, 0, r, .55, r, r === .28)
    }
    for (const s of [-1, 1]) {
      add('deck', gold, origin, 0, s * .29, 0, .14, .035, .14)
      add('hoop', light, origin, 0, s * .31, 0, .148, .12, .148, true)
      add('spire', ivory, origin, 0, s * .388, 0, .062, .18, .062, false, s < 0 ? Math.PI : 0)
      around(8, .157, s * .19, (frame, i) => {
        add('spire', i % 2 ? ivory : gold, frame, 0, 0, 0, .036, .29, .042, false, s * .58 + (s > 0 ? Math.PI : 0))
      })
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const r = .273 + .047 * i
        const h = .35 + .022 * i
        add('spire', i % 2 ? ivory : gold, origin, s * r, .035 * i, 0, .04, h, .055, false, -s * .66)
        add('spire', i % 2 ? light : ice, origin, s * r, .035 * i, .03, .011, h * .9, .031, true, -s * .66)
        add('spire', gold, origin, s * (r - .05), -.2, 0, .025, .39 - .048 * i, .033, false, Math.PI - s * .58)
      }
    }
  })
  node.position.y = ringLayout.heartY
  return node
}

function orbit() {
  const root = new Group()
  root.name = '王庭轨道建筑群'
  root.scale.setScalar(royalRadii.orbit / ringLayout.edge)
  const inner = starRing(orbitParts[0], ringLayout.inner, 12, .13)
  inner.rotation.set(.065, 0, .125)
  const outer = starRing(orbitParts[1], ringLayout.outer, 18, .17)
  outer.rotation.z = -.095
  root.add(inner, outer, heart())
  return root
}

const folder = new URL('../src/assets/models/', import.meta.url)
await mkdir(folder, { recursive: true })
for (const [file, model] of [['belka.glb', globe()], ['crown-orbit.glb', orbit()], ['sentemus.glb', fortressWorld()]]) {
  const glb = await new GLTFExporter().parseAsync(model, { binary: true, trs: true })
  await writeFile(new URL(file, folder), new Uint8Array(glb))
  console.log(file, glb.byteLength)
}
