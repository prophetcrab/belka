import type { Planet, Satellite, World } from '../../types/map'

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

export function emptyWorld(): World {
  return {
    name: '', position: null, stars: [{ name: '', type: 'G', color: '#ffcc44' }],
    planetCount: 0, population: '', affiliation: '', description: '', planets: [],
  }
}
