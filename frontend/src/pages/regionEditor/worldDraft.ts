import type { AsteroidBelt, Planet, Satellite, World, WorldStar } from '../../types/map'
import { STAR_COLORS } from '../../styles/worldPalette.ts'
import { ROYAL_ORBIT, ROYAL_WORLD } from '../../data/worldOptions.ts'
import { royalRadii } from '../../data/royalModels.ts'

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

export function isBlankPlanet(planet: Planet) {
  return planet.type === '岩石' && Object.entries(planet).every(([field, value]) =>
    field === 'type' || !value || (Array.isArray(value) && !value.length))
}

export function royalOrbit(): Satellite {
  return {
    ...emptySatellite(), name: '王庭轨道建筑群', type: ROYAL_ORBIT, diameter: String(royalRadii.orbit * 2000),
    population: '5400 亿', habitability: '宜居', affiliation: '贝尔卡帝国', species: ['贝尔卡人'],
    description: '人工内星环、人工外星环与永恒之心构成轨道建筑群的核心。整个轨道区从地表上空 400 公里延伸至距地心 14 万公里处。',
  }
}

export function royalWorld(): Planet {
  return {
    ...emptyPlanet(), name: '贝尔卡主星', type: ROYAL_WORLD, diameter: String(royalRadii.sea * 2000),
    population: '18 亿', magicDensity: '33000', habitability: '宜居', cityType: '都市世界',
    affiliation: '贝尔卡帝国', species: ['贝尔卡人'], satellites: [royalOrbit()],
    description: '贝尔卡行星是帝国的王庭世界，又称皇冠世界。海平面半径 6,400 公里，计入地表建筑后达 6,800 公里。中层区常住人口 15 亿，上层区 3 亿。',
  }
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
