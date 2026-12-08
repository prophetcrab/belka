export interface SubRegion {
  name: string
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

export interface Satellite {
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

export interface Planet {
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

export const REGION_COLORS: Record<string, { fill: string; edge: string }> = {
  'wangting': { fill: '#dc2626', edge: '#f87171' },
  'yinhang':  { fill: '#7c3aed', edge: '#a78bfa' },
  'shaowei':  { fill: '#0891b2', edge: '#22d3ee' },
  'panshi':   { fill: '#4f46e5', edge: '#818cf8' },
  'yunxiao':  { fill: '#2563eb', edge: '#60a5fa' },
  'andong':   { fill: '#ea580c', edge: '#fb923c' },
  'bianjing': { fill: '#059669', edge: '#34d399' },
  'xuanwo':   { fill: '#a21caf', edge: '#d946ef' },
}

export const REGION_NAMES: Record<string, string> = {
  'wangting': '王庭星区',
  'yinhang':  '引航星区',
  'shaowei':  '哨卫星区',
  'panshi':   '磐石星区',
  'yunxiao':  '云霄星区',
  'andong':   '安东星区',
  'bianjing': '边境星区',
  'xuanwo':   '漩涡星区',
}

export const SUBREGION_COLORS = {
  district: { fill: '#eab308', edge: '#fbbf24' },
  route:    { fill: '#22d3ee', edge: '#67e8f9' },
} as const

export const Y_EDIT = 0.35
