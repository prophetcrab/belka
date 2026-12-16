import {
  Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3,
} from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { fortressRadius, fortressSites } from '../src/data/royalModels.ts'
import { randomStream } from '../src/galaxy/starField.ts'
import { around, assembly, pose } from './modelParts.mjs'

const tau = Math.PI * 2
const iron = '#273343', slate = '#4e6376', silver = '#b8c3cd', bronze = '#97502f'
const amber = '#ffaf46', lamp = '#ffe2a2', ice = '#99eeff'
const sites = fortressSites.map(point => new Vector3(...point))

// 在球面采样玄武岩、铁红色台地与极地积雪，色带和起伏共用同一份地形。
function terrain() {
  const globe = new SphereGeometry(1, 256, 160)
  const vertices = globe.attributes.position
  const colors = new Float32Array(vertices.count * 3)
  const field = new ImprovedNoise()
  const stone = new Color('#19283a'), red = new Color('#995038'), ridge = new Color('#999188')
  const snow = new Color('#c9dce5')
  const color = new Color(), p = new Vector3()
  const clamp = n => Math.max(0, Math.min(1, n))
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i)
    const sample = f => field.noise(p.x * f + 24.7, p.y * f + 6.1, p.z * f)
    const height = sample(3) * .68 + sample(8) * .36 + sample(22) * .2 + sample(65) * .1
    const grit = sample(131)
    color.copy(stone).lerp(red, clamp(height * 2 + .2))
      .lerp(ridge, clamp(height * 2.4 - .65))
      .lerp(snow, clamp((Math.abs(p.y) + .18 * height - .78) * 7))
      .multiplyScalar(.86 + grit * .72)
    color.toArray(colors, i * 3)
    p.multiplyScalar(1 + .021 * height + .004 * grit)
    vertices.setXYZ(i, p.x, p.y, p.z)
  }
  globe.setAttribute('color', new Float32BufferAttribute(colors, 3))
  globe.computeVertexNormals()
  // 经线两侧共享光照法线，极点处未被三角形使用的顶点也需要单位法线。
  const normals = globe.attributes.normal
  for (let row = 0; row <= globe.parameters.heightSegments; row++) {
    const first = row * (globe.parameters.widthSegments + 1)
    const last = first + globe.parameters.widthSegments
    if (!row || row === globe.parameters.heightSegments) {
      for (let i = first; i <= last; i++) normals.setXYZ(i, 0, row ? -1 : 1, 0)
    } else {
      p.fromBufferAttribute(normals, first).add(new Vector3().fromBufferAttribute(normals, last)).normalize()
      normals.setXYZ(first, p.x, p.y, p.z)
      normals.setXYZ(last, p.x, p.y, p.z)
    }
  }
  const mesh = new Mesh(globe, new MeshStandardMaterial({ vertexColors: true, roughness: .89 }))
  mesh.name = '玄武岩高原'
  return mesh
}

// 局部 Y 轴朝天顶，X 轴沿大圆指向相邻城市。
function frameAt(normal, target) {
  const side = new Vector3().crossVectors(target, normal).normalize()
  return new Matrix4().makeBasis(new Vector3().crossVectors(normal, side), normal, side)
}

function railways() {
  return assembly('跨城铁路', add => {
    sites.forEach((from, i) => {
      for (const to of sites.slice(i + 1)) {
        if (from.dot(to) < .4) continue
        const base = frameAt(from, to)
        const count = 24, gap = .20
        const step = (from.angleTo(to) - 2 * gap) / count
        for (let j = 0; j < count; j++) {
          const frame = base.clone().multiply(new Matrix4().makeRotationZ(-gap - (j + .5) * step))
          add('box', j % 3 ? iron : slate, frame, 0, 1.004, 0, step * 1.06, .024, .032)
          add('box', bronze, frame, 0, 1.017, 0, step * .94, .005, .026)
          add('box', amber, frame, 0, 1.021, 0, step * .99, .002, .006, true)
          if (j % 6 === 2) {
            add('box', silver, frame, 0, 1.014, 0, .013, .014, .046)
            add('box', lamp, frame, 0, 1.023, 0, .008, .003, .035, true)
          }
        }
      }
    })
  })
}

function walls(base, add) {
  // 两道五角形台阶城墙围绕低处的居住区，五个角各连一条跨城线路。
  add('deck', iron, base, 0, .988, 0, .209, .048, .209)
  add('deck', slate, base, 0, 1.013, 0, .186, .005, .186)
  for (const size of [1, .76]) {
    for (let i = 0; i < 10; i++) {
      const end = j => {
        const r = (j % 2 ? .19 : .253) * size
        return new Vector3(Math.cos(j * tau / 10) * r, 0, -Math.sin(j * tau / 10) * r)
      }
      const a = end(i), b = end(i + 1)
      const mid = a.clone().lerp(b, .5)
      const face = pose(mid.x, 0, mid.z, 0, Math.atan2(a.z - b.z, b.x - a.x)).premultiply(base)
      const length = a.distanceTo(b)
      const y = 1.017 + .016 * size
      add('box', iron, face, 0, 1.001, 0, length * 1.03, .053, .035)
      add('box', size === 1 ? silver : bronze, face, 0, y - .006, 0, length, .012, .026)
      add('box', amber, face, 0, y + .001, 0, length, .003, .007, true)
      for (const x of [-.32, 0, .32]) {
        add('box', slate, face, length * x, y - .004, 0, .01, .022, .034)
      }
    }
  }
  around(5, .248, 0, gate => {
    gate.premultiply(base)
    add('box', iron, gate, 0, 1.006, 0, .07, .074, .076)
    add('box', bronze, gate, 0, 1.044, 0, .066, .01, .071)
    for (const s of [-1, 1]) {
      add('box', silver, gate, 0, 1.045, s * .024, .051, .027, .015)
      add('box', lamp, gate, .001, 1.06, s * .024, .038, .003, .008, true)
    }
    add('box', amber, gate, .014, 1.051, 0, .053, .005, .008, true)
    add('box', lamp, gate, -.134, 1.019, 0, .13, .005, .007, true)
  })
  add('deck', iron, base, 0, 1.029, 0, .083, .034, .083)
  add('hoop', lamp, base, 0, 1.047, 0, .078, .09, .078, true)
  add('tower', silver, base, 0, 1.069, 0, .05, .046, .05)
  add('tower', iron, base, 0, 1.096, 0, .026, .026, .026)
  add('deck', ice, base, 0, 1.11, 0, .012, .004, .012, true)
}

export function fortressWorld() {
  const planet = new Group()
  planet.name = '森特姆斯'
  planet.scale.setScalar(fortressRadius)
  const random = randomStream(8400)
  const frames = sites.map(p => frameAt(p, sites.find(q => q !== p && p.dot(q) > .4)))
  const cities = assembly('十二城垣', add => {
    for (const frame of frames) walls(frame, add)
  })
  const streets = assembly('阶梯街区', add => {
    for (const frame of frames) {
      for (const r of [.089, .109, .129, .148]) {
        around(40, r, 1.015, (block, j) => {
          if (j % 8 === 0) return
          block.premultiply(frame)
          const h = .007 + random() ** 2 * .026
          add('box', random() > .68 ? silver : iron, block, 0, h / 2, 0, .016, h, .012)
          add('box', random() > .84 ? ice : amber, block, 0, h, 0, .01, .003, .005, true)
        })
      }
    }
  })
  streets.userData.detail = true
  planet.add(terrain(), railways(), cities, streets)
  return planet
}
