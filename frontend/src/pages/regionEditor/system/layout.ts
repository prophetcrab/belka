import type { AsteroidBelt, Structure, World } from '../../../types/map.ts'
import { STAR_COLORS } from '../../../styles/worldPalette.ts'
import { minerals, previewRadius, structures } from './appearance.ts'

export type Body = {
  id: string
  structure?: Structure
  index: number
  parent?: number
  name: string
  type: string
  tint: string
  radius: number
  orbit: number
  phase: number
  speed: number
} & (
  | { kind: 'belt'; belt: AsteroidBelt }
  | { kind: 'star' | 'planet' | 'moon'; belt?: never }
)

export type BeltBody = Extract<Body, { kind: 'belt' }>
// 两种预览使用相同的屏幕半径下限，单位为 CSS 像素。
export const minRadiusPx = { star: 10, planet: 6, moon: 2.6 }

export type System = ReturnType<typeof layoutSystem>
export type SelectBody = (body: Body) => void
export const planetStyle: Record<string, { tint: string; size: number; material: number }> = {
  大陆: { tint: '#63cda9', size: .4, material: 0 },
  岩石: { tint: '#b2a69d', size: .33, material: 1 },
  沙漠: { tint: '#f8bf79', size: .37, material: 2 },
  气态: { tint: '#edab76', size: .63, material: 3 },
  熔岩: { tint: '#ff6840', size: .34, material: 4 },
  冰: { tint: '#b6eaff', size: .36, material: 5 },
  海洋: { tint: '#328de6', size: .4, material: 6 },
  森林: { tint: '#65cb75', size: .42, material: 7 },
  都市: { tint: '#f6cd70', size: .4, material: 8 },
  人工构造体: { tint: '#9cb6ff', size: .45, material: 9 },
}
const stellarSize: Record<string, number> = {
  O: 1.08, B: 1.02, A: .98, F: .93, G: .87, K: .80, M: .71, WD: .52, NS: .42, BH: .64,
}

// 两种预览共用一份轨道，按天体顺序分配示意距离，为行星环和卫星留出空间。
export function layoutSystem(world: Pick<World, 'stars' | 'planets' | 'belts'>) {
  const bodies: Body[] = []
  const stars = world.stars.length
  const spread = stars === 1 ? 0 : stars === 2 ? 1.3 : 1.8
  let extent = 0
  world.stars.forEach((star, index) => {
    const radius = previewRadius('star', star.diameter, stellarSize[star.type] ?? .87) * (stars > 1 ? .7 : 1)
    bodies.push({
      id: 's' + index, kind: 'star', index, name: star.name || '恒星 ' + (index + 1),
      type: star.type, tint: star.color || STAR_COLORS[star.type] || '#ffcc44',
      radius, orbit: spread, phase: Math.PI * 2 * index / stars, speed: .11,
    })
    extent = Math.max(extent, spread + radius * (star.type === 'BH' ? 2.6 : 1.45))
  })
  function placeBelts(after: number) {
    world.belts.forEach((belt, index) => {
      if (belt.after !== after) return
      const radius = .17 + belt.width * .006
      const orbit = extent + .38 + radius
      bodies.push({
        id: 'b' + index, kind: 'belt', index, name: belt.name || '小行星带 ' + (index + 1),
        type: belt.material, tint: minerals[belt.material][0], belt,
        radius, orbit, phase: -2.4, speed: .58 / orbit ** 1.5,
      })
      extent = orbit + radius
    })
  }
  placeBelts(0)
  world.planets.forEach((planet, index) => {
    const style = planetStyle[planet.type] ?? planetStyle.岩石
    const radius = previewRadius('planet', planet.diameter, style.size)
    const structure = planet.type === '人工构造体' ? planet.structure || '太空港' : undefined
    const outer = radius * (planet.type === '气态' ? 1.86 : 1)
    let margin = outer + .14
    const moons = planet.satellites.map(moon => {
      const look = planetStyle[moon.type] ?? planetStyle.岩石
      const radius = previewRadius('moon', moon.diameter, Math.min(.13, look.size * .31))
      const reach = moon.type === '气态' ? radius * 1.86 : radius
      const orbit = margin + reach + .13
      margin = orbit + reach + .12
      return { orbit, radius, look }
    })
    const orbit = extent + .54 + margin
    const phase = index * 2.4 - .55
    bodies.push({
      id: 'p' + index, kind: 'planet', index, name: planet.name || (structure ?? '行星') + ' ' + (index + 1),
      type: planet.type, structure, tint: structure ? structures[structure].tint : style.tint, radius,
      orbit, phase, speed: .58 / orbit ** 1.5,
    })
    planet.satellites.forEach((moon, i) => {
      const { orbit: r, radius, look } = moons[i]
      const structure = moon.type === '人工构造体' ? moon.structure || '太空港' : undefined
      bodies.push({
        id: 'p' + index + 'm' + i, kind: 'moon', index: i, parent: index,
        name: moon.name || (structure ?? '卫星') + ' ' + (i + 1), type: moon.type,
        structure, tint: structure ? structures[structure].tint : look.tint, radius, orbit: r, phase: phase - 1 + i * 2.4, speed: .32 / r ** 1.5,
      })
    })
    extent = orbit + margin
    placeBelts(index + 1)
  })
  return { bodies, extent: Math.max(4.2, extent) }
}

export function systemPositions(system: System, elapsed: number, positions = new Map<string, { x: number; z: number }>()) {
  for (const body of system.bodies) {
    if (body.kind === 'belt') continue
    const center = body.parent === undefined ? undefined : positions.get('p' + body.parent)
    const angle = body.phase + elapsed * body.speed
    let point = positions.get(body.id)
    if (!point) {
      point = { x: 0, z: 0 }
      positions.set(body.id, point)
    }
    point.x = (center?.x ?? 0) + body.orbit * Math.cos(angle)
    point.z = (center?.z ?? 0) + body.orbit * Math.sin(angle)
  }
  return positions
}
