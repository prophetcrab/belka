import { ringLayout } from '../../data/royalModels.ts'
import type { World } from '../../types/map.ts'
import { layoutSystem, mainOrbits, minPixels, satelliteSystem, type Body, type System } from '../regionEditor/system/layout.ts'
import type { OrbitView } from './districtCamera.ts'

export const oblique = { yaw: -.15, pitch: .62, interior: 0 }
export const overhead = { yaw: 0, pitch: Math.PI / 2, interior: 0 }

// 全景只给主轨道分配空间。进入卫星系时仍使用编辑器中的母星、卫星编号。
export function chartSystem(world: World, parent: number | null) {
  if (parent !== null) {
    const local = satelliteSystem(layoutSystem(world), parent)
    if (local) return local
  }
  const system = mainOrbits(world, world.planets.length > 6 ? 2.8 : .45)
  // 大星系全景缩得更小，同步加快整组轨道，保留内快外慢的周期比例。
  const rate = Math.min(3, Math.max(1, system.extent / 12))
  for (const body of system.bodies) body.speed *= rate
  return system
}

export function bodyInfo(world: World, body: Body) {
  if (body.belt) return
  if (body.kind === 'star') return world.stars[body.index]
  if (body.parent !== undefined) return world.planets[body.parent].satellites[body.index]
  return world.planets[body.index]
}

type LabelBox = { x: number; y: number; w: number; h: number }
function overlaps(a: LabelBox, b: LabelBox) {
  return Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h
}

// 正交相机与标注共用一套像素坐标，轨道面先绕 Y 轴转向，再绕 X 轴倾斜。
export function systemChart(system: System, view: OrbitView, width: number, height: number,
  selected: string, labels: boolean, elapsed = 0) {
  const cx = width * (.5 + view.x), cy = height * (.53 + view.y)
  const tilt = Math.sin(view.pitch)
  const fit = Math.max(1, Math.min(width * .447, height * .366 / Math.max(.44, tilt)))
  const scale = fit / system.extent * view.zoom
  const entries = system.bodies.map(body => {
    // 带区的粒子绕行，名称固定在带上。单恒星和卫星系的母星只自转。
    const phase = body.phase + (body.orbit && !body.belt ? elapsed * body.speed : 0)
    const angle = phase - view.yaw
    const orbit = body.orbit * scale
    const x = cx + orbit * Math.cos(angle), y = cy + orbit * Math.sin(angle) * tilt
    // 全景中仍保留直径差异，拉近后平滑过渡到布局半径。带区宽度始终跟随轨道。
    const weight = body.kind === 'star' || body.type === '气态' ? 8 : 5
    const floor = body.belt ? 0 : minPixels(body) + body.radius * weight
    const radius = Math.hypot(floor, body.radius * scale)
    // 同心建筑群的几何中心与母星重合，拾取和标注都要留出中间的空隙。
    const rings = !body.belt && body.envelope ? {
      inner: radius * ringLayout.inner / ringLayout.edge,
      outer: radius * ringLayout.outer / ringLayout.edge,
      heartY: y - radius * Math.cos(view.pitch) * ringLayout.heartY / ringLayout.edge,
    } : undefined
    return { body, x, y, orbit, radius, phase, angle, rings, label: undefined as LabelBox | undefined }
  })
  const boxes: LabelBox[] = entries.filter(p => !p.body.belt && !p.rings)
    .map(p => ({ x: p.x, y: p.y, w: p.radius + 2, h: p.radius + 2 }))
  boxes.push({ x: 0, y: 0, w: 180, h: width > 440 ? 102 : 78 }, { x: width, y: 0, w: 176, h: 62 })
  // 先为选中项和主天体放置标注。空间不足时省略次要名称，仍能从目录选取。
  const priority = (body: Body) => body.id === selected ? 0 : body.belt ? 3 : body.kind === 'moon' ? 2 : 1
  for (const entry of [...entries].sort((a, b) => priority(a.body) - priority(b.body))) {
    const { body, x, y, radius, rings } = entry
    if (body.id !== selected && (!labels || (body.kind === 'moon' && !rings && !body.showName && view.zoom < 2.2))) continue
    if (x < 0 || x > width || y < 0 || y > height) continue
    const w = Math.min(88, body.name.length * 6.5 + 5)
    const dx = (x < cx ? -1 : 1) * (w + radius + 8)
    const dy = (y < cy ? -1 : 1) * (radius * (rings ? tilt : 1) + 16)
    const offsets = rings ? [[dx, 0], [-dx, 0], [0, dy], [0, -dy]]
      : [[0, dy], [dx, 0], [0, -dy], [-dx, 0], [dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy]]
    // 公转时每帧都要避让，找到可用位置即可停止。选中项至少保留一个屏内候选。
    for (const [a, b] of offsets) {
      const box = { x: x + a, y: y + b, w, h: 10 }
      if (box.x <= w + 3 || box.x >= width - w - 3 || box.y <= 48 || box.y >= height - 14) continue
      if (!boxes.some(other => overlaps(other, box))) {
        entry.label = box
        break
      }
      if (body.id === selected) entry.label ??= box
    }
    if (entry.label) boxes.push(entry.label)
  }
  return { width, height, cx, cy, tilt, scale, entries }
}

export type SystemChart = ReturnType<typeof systemChart>
