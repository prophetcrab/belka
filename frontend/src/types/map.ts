export interface StarRegionSection {
  title: string
  body: string
  items?: string[]
}

export interface StarRegion {
  id: string
  name: string
  description?: string
  subtitle?: string
  stats?: { label: string; value: string; detail?: { type: string } }[]
  sections?: StarRegionSection[]
  controlPoints: number[][]   // XZ 平面，银心原点
  color: string
  edgeColor: string
  opacity: number
}

export interface RegionRecord extends Omit<StarRegion, 'id' | 'edgeColor' | 'controlPoints' | 'opacity'> {
  nation_id: string
  region_id: string
  vertices: [number, number][]
}

export interface DistrictInfo {
  capital: string
  inner_worlds: string
  outer_worlds: string
  inhabited_worlds: string
  other_worlds: string
  population: string
  description: string
}

export type District = SubRegion & Partial<DistrictInfo>

export type WorldRecord = Omit<World, 'planetCount' | 'population'> & {
  region_id: string
  owner_name: string
  district_name?: string
}

export interface SubRegion {
  name: string
  cell_index?: number | null
  drawn: boolean
  vertices: [number, number][]
}

/** 国家（星区之上的一层势力多边形） */
export interface Nation {
  nation_id: string
  name: string
  color: string
  vertices: [number, number][]
}

export interface City {
  name: string
  population: string
  affiliation: string
  description: string
}

interface CelestialBody {
  name: string
  type: string
  diameter: string
  tempRange: string
  habitability: string
  magicDensity: string
  magicAttribute: string
  species: string[]
  population: string
  cityType: string
  cities: City[]
  affiliation: string
  description: string
}

export type Satellite = CelestialBody

export interface Planet extends CelestialBody {
  satellites: Satellite[]
}

export interface WorldStar {
  name: string
  type: string
  color: string
}

export interface World {
  name: string
  /** 摆放坐标；null 表示尚未放置（区别于合法的原点坐标 [0, 0]） */
  position: [number, number] | null
  stars: WorldStar[]
  planetCount: number
  population: string
  affiliation: string
  description: string
  planets: Planet[]
}
