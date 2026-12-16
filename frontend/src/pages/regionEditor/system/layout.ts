import type { AsteroidBelt, City, Structure, World } from '../../../types/map.ts'
import { GIANT_COLORS, STAR_COLORS } from '../../../styles/worldPalette.ts'
import { FORTRESS_WORLD, ROYAL_ORBIT, ROYAL_WORLD } from '../../../data/worldOptions.ts'
import { royalRadii } from '../../../data/royalModels.ts'
import { diameterKm, minerals, previewRadius, structures } from './appearance.ts'

export type Body = {
  id: string
  structure?: Structure
  showName?: boolean
  cityType?: string
  cities?: City[]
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
  | { kind: 'star' | 'planet' | 'moon'; belt?: never; envelope?: number; sizeRatio?: number }
)

export type BeltBody = Extract<Body, { kind: 'belt' }>
type SolidBody = Exclude<Body, BeltBody>
// 两种预览使用相同的屏幕半径下限，单位为 CSS 像素。
const minRadiusPx = { star: 10, planet: 6, moon: 2.6 }
export function minPixels(body: SolidBody) {
  return body.envelope ? minRadiusPx.planet * body.envelope : minRadiusPx[body.kind]
}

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
  [ROYAL_WORLD]: { tint: '#ffda94', size: .45, material: 14 },
  [ROYAL_ORBIT]: { tint: '#87ecff', size: 1.15, material: 15 },
  [FORTRESS_WORLD]: { tint: '#ffa664', size: .41, material: 16 },
}
const stellarSize: Record<string, number> = {
  O: 1.08, B: 1.02, A: .98, F: .93, G: .87, K: .80, M: .71, WD: .52, NS: .42, BH: .64,
}

type SystemData = Pick<World, 'stars' | 'planets' | 'belts'>

export function mainOrbits(world: SystemData, innerGap: number) {
  const planets = world.planets.map(planet => ({ ...planet, satellites: [] }))
  return layoutSystem({ ...world, planets }, innerGap)
}

// 卫星过多时，按行星本身的大小重新分配全景轨道，保留原始天体编号供编辑。
export function systemOverview(world: SystemData) {
  if (world.planets.reduce((count, p) => count + p.satellites.length, 0) <= 16) return
  return mainOrbits(world, 2.6)
}

export function satelliteSystem(system: System, index: number) {
  const host = system.bodies.find(b => b.kind === 'planet' && b.index === index)
  const moons = system.bodies.filter(b => b.parent === index)
  if (!host || !moons.length) return
  const extent = Math.max(...moons.map(m => m.orbit + m.radius * (m.type === '气态' ? 1.86 : 1))) + .2
  const center = { ...host, orbit: 0, phase: 0, speed: 0 }
  return { bodies: [center, ...moons], extent }
}

// 两种预览共用一份轨道，按天体顺序分配示意距离，为行星环和卫星留出空间。
export function layoutSystem(world: SystemData, innerGap = 0) {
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
  extent += innerGap
  placeBelts(0)
  world.planets.forEach((planet, index) => {
    const style = planetStyle[planet.type] ?? planetStyle.岩石
    const tint = planet.type === '气态' ? GIANT_COLORS.get(planet.name) ?? style.tint : style.tint
    const radius = previewRadius('planet', planet.diameter, style.size)
    const structure = planet.type === '人工构造体' ? planet.structure || '太空港' : undefined
    const outer = radius * (planet.type === '气态' ? 1.86 : 1)
    // 组合卫星以行星为原点。先为完整环系留位，普通卫星的顺序不影响净空。
    const complex = planet.satellites.find(m => m.type === ROYAL_ORBIT)
    const sizeRatio = complex ? orbitRatio(planet.diameter, complex.diameter, planet.type === ROYAL_WORLD) : 1
    const complexRadius = complex ? outer * Math.max(2.35, Math.min(3.2, 1.75 + .65 * Math.log10(sizeRatio))) : outer
    // 多月系统留出中心标注空间，外层小卫星之间的空隙适当收窄。
    const crowded = planet.satellites.length > 8
    let margin = complexRadius + (crowded ? 1.6 : .14)
    const moons = planet.satellites.map(moon => {
      const look = planetStyle[moon.type] ?? planetStyle.岩石
      if (moon.type === ROYAL_ORBIT) return { orbit: 0, radius: complexRadius, look }
      const radius = previewRadius('moon', moon.diameter, Math.min(.13, look.size * .31))
      const reach = moon.type === '气态' ? radius * 1.86 : radius
      const gap = crowded && radius < .11 ? .025 : .125
      const orbit = margin + reach + gap
      margin = orbit + reach + gap
      return { orbit, radius, look }
    })
    const orbit = extent + .54 + margin
    const phase = index * 2.4 - .55
    bodies.push({
      id: 'p' + index, kind: 'planet', index, name: planet.name || (structure ?? '行星') + ' ' + (index + 1),
      type: planet.type, cityType: planet.cityType, cities: planet.cities,
      structure, tint: structure ? structures[structure].tint : tint, radius,
      orbit, phase, speed: .58 / orbit ** 1.5,
    })
    planet.satellites.forEach((moon, i) => {
      const { orbit: r, radius: moonRadius, look } = moons[i]
      const structure = moon.type === '人工构造体' ? moon.structure || '太空港' : undefined
      bodies.push({
        id: 'p' + index + 'm' + i, kind: 'moon', index: i, parent: index,
        name: moon.name || (structure ?? '卫星') + ' ' + (i + 1), type: moon.type, cityType: moon.cityType,
        structure, tint: structure ? structures[structure].tint : look.tint, radius: moonRadius, orbit: r,
        showName: r > 0 && (planet.satellites.length <= 6 || !!structure || (diameterKm(moon.diameter) ?? 0) >= 1000),
        phase: phase - 1 + i * 2.4, speed: r ? .32 / r ** 1.5 : 0,
        ...(moon.type === ROYAL_ORBIT && { envelope: complexRadius / radius, sizeRatio }),
      })
    })
    extent = orbit + margin
    placeBelts(index + 1)
  })
  return { bodies, extent: Math.max(4.2, extent) }
}

function orbitRatio(planet: string, orbit: string, royal: boolean) {
  const { sea, city, orbit: edge } = royalRadii
  const surface = (diameterKm(planet) ?? sea * 2000) * (royal ? city / sea : 1)
  const ratio = (diameterKm(orbit) ?? edge * 2000) / surface
  return Number.isFinite(ratio) && ratio > 0 ? ratio : edge / city
}

export type RoyalPair = [planet: SolidBody, orbit: SolidBody]

export function royalPair(system: System, selected?: Body): RoyalPair | undefined {
  if (!selected || (selected.kind !== 'planet' && selected.type !== ROYAL_ORBIT)) return
  const index = selected.parent ?? selected.index
  const planet = system.bodies.find(b => b.kind === 'planet' && b.index === index)
  const orbit = system.bodies.find(b => b.type === ROYAL_ORBIT && b.parent === index)
  if (planet && !planet.belt && orbit && !orbit.belt) return [planet, orbit]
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
