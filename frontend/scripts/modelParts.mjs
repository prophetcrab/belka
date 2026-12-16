import {
  BoxGeometry, Color, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4,
  MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, TorusGeometry, Vector3,
} from 'three'

const tau = Math.PI * 2
const shell = new MeshStandardMaterial({ metalness: .32, roughness: .46 })
const emission = new MeshBasicMaterial()
const shapes = {
  box: new BoxGeometry(),
  deck: new CylinderGeometry(1, 1, 1, 24),
  tower: new CylinderGeometry(.55, 1, 1, 6),
  spire: new CylinderGeometry(.015, 1, 1, 6),
  gem: new OctahedronGeometry(),
  rail: new TorusGeometry(1, .0028, 6, 192).rotateX(Math.PI / 2),
  hoop: new TorusGeometry(1, .027, 8, 64).rotateX(Math.PI / 2),
}

export function pose(x, y, z, rx = 0, ry = 0, rz = 0) {
  return new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
}

// 在 XZ 圆周上放置局部坐标系，局部 +X 朝外，+Y 沿极轴。
export function around(count, radius, height, build, start = 0) {
  for (let i = 0; i < count; i++) {
    const a = i * tau / count + start
    build(pose(radius * Math.cos(a), height, -radius * Math.sin(a), 0, a), i)
  }
}

// 每个建筑群独立合批，保留命名节点，让查看器能够单独旋转、隐藏或替换。
export function assembly(name, build) {
  const node = new Group()
  node.name = name
  const batches = new Map()
  function add(shape, color, frame, x, y, z, w, h, d, lit = false, roll = 0) {
    const key = shape + (lit ? '-light' : '-hull')
    if (!batches.has(key)) batches.set(key, { shape, lit, parts: [] })
    const matrix = pose(x, y, z, 0, 0, roll).scale(new Vector3(w, h, d)).premultiply(frame)
    batches.get(key).parts.push({ matrix, color: new Color(color) })
  }
  build(add)
  for (const [key, { shape, lit, parts }] of batches) {
    const instances = new InstancedMesh(shapes[shape], lit ? emission : shell, parts.length)
    instances.name = name + '-' + key
    parts.forEach(({ matrix, color }, i) => {
      instances.setMatrixAt(i, matrix)
      instances.setColorAt(i, color)
    })
    node.add(instances)
  }
  return node
}
