import type { District, DistrictInfo, Nation, RegionRecord, SubRegion, WorldRecord } from '../types/map'
import { request } from './client.ts'

const encode = encodeURIComponent
const regionPath = (id: string) => `/regions/${encode(id)}`
type RegionChange = Partial<Pick<RegionRecord, 'name' | 'nation_id' | 'color' | 'vertices'>>
type Grouped = Record<string, SubRegion[]>

export function listNations(signal?: AbortSignal) {
  return request<Nation[]>('/nations', { signal })
}

export function saveNation({ nation_id, name, vertices, color }: Nation) {
  return request<null>(`/nations/${encode(nation_id)}`, { method: 'PUT', body: { name, vertices, color } })
}

export function deleteNation(id: string) {
  return request<null>(`/nations/${encode(id)}`, { method: 'DELETE' })
}

export function listRegions(signal?: AbortSignal) {
  return request<RegionRecord[]>('/regions', { signal })
}

export function saveRegion(id: string, body: RegionChange) {
  return request<null>(regionPath(id), { method: 'PUT', body })
}

export function deleteRegion(id: string) {
  return request<null>(regionPath(id), { method: 'DELETE' })
}

export function listDistricts(signal?: AbortSignal) {
  return request<Grouped>('/districts', { signal })
}

export function listDrawnDistricts(signal?: AbortSignal) {
  return request<Grouped>('/districts?drawn=1', { signal })
}

export function listRoutes(signal?: AbortSignal) {
  return request<Grouped>('/routes', { signal })
}

export function regionDistricts(signal: AbortSignal, id: string) {
  return request<District[]>(`${regionPath(id)}/districts`, { signal })
}

export function regionRoutes(signal: AbortSignal, id: string) {
  return request<SubRegion[]>(`${regionPath(id)}/routes`, { signal })
}

export function saveDistrictInfo(id: string, name: string, info: DistrictInfo) {
  return request<null>(`${regionPath(id)}/districts`, { method: 'PUT', body: { name, ...info } })
}

export function saveShape(id: string, kind: 'districts' | 'routes', { name, drawn, vertices }: SubRegion) {
  return request<null>(`${regionPath(id)}/${kind}`, { method: 'PUT', body: { name, drawn, vertices } })
}

export function deleteShape(id: string, kind: 'districts' | 'routes', name: string) {
  return request<null>(`${regionPath(id)}/${kind}/${encode(name)}`, { method: 'DELETE' })
}

export function listWorlds(signal?: AbortSignal, region?: string) {
  const query = region ? `?region=${encode(region)}` : ''
  return request<WorldRecord[]>('/worlds' + query, { signal })
}

export function saveWorld(body: WorldRecord) {
  return request<null>('/worlds', { method: 'PUT', body })
}

export function deleteWorld(id: string, owner: string, name: string) {
  return request<null>(`/worlds/${encode(id)}/${encode(owner)}/${encode(name)}`, { method: 'DELETE' })
}
