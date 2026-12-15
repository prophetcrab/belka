import type { AsteroidBelt, Planet, Satellite, World, WorldStar } from '../../types/map'
import { STAR_COLORS } from '../../styles/worldPalette.ts'

export function emptySatellite(): Satellite {
  return {
    name: '', type: '岩石', diameter: '', tempRange: '', habitability: '',
    magicDensity: '', magicAttribute: '', species: [], population: '', cityType: '',
    cities: [], affiliation: '', description: '',
  }
}

export function emptyPlanet(): Planet {
  return { ...emptySatellite(), satellites: [] }
}

export function emptyStar(): WorldStar {
  return { name: '', type: 'G', color: STAR_COLORS.G, diameter: '' }
}

export function emptyWorld(): World {
  return {
    name: '', position: null, stars: [emptyStar()],
    belts: [], affiliation: '', description: '', planets: [],
  }
}

// 仅供用户主动选择的快速起稿，空白表单不会自动添加行星。
export function samplePlanets(): Planet[] {
  return ['熔岩', '大陆', '气态', '冰'].map((type, index) => ({
    ...emptyPlanet(), name: ['赤曜', '澄海', '环穹', '霜原'][index], type,
    satellites: index === 1 ? [{ ...emptySatellite(), name: '银月' }] : [],
  }))
}

export function emptyBelt(planetCount: number): AsteroidBelt {
  return { name: '', material: '硅酸岩', after: Math.min(planetCount, 2), width: 45, density: 65 }
}

// 删除轨道时，位于其外侧的带随之向内移一位。
export function removePlanet(world: World, index: number) {
  return {
    planets: world.planets.filter((_, i) => i !== index),
    belts: world.belts.map(b => b.after > index ? { ...b, after: b.after - 1 } : b),
  }
}
