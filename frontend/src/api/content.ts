import type { GeographyData } from '../data/geography'
import type { CharacterDetail } from '../data/characters'
import type { Artwork, SpeciesData, SpeciesEntry } from '../types/content'
import { request } from './client.ts'

export function getCharacter(signal: AbortSignal, id: string) {
  return request<CharacterDetail>(`/characters/${encodeURIComponent(id)}`, { signal })
}

export function getGeography(signal: AbortSignal, id: string) {
  return request<GeographyData>(`/geography/${encodeURIComponent(id)}`, { signal })
}

export function listArtworks(signal: AbortSignal) {
  return request<Artwork[]>('/gallery', { signal })
}

type SpeciesRecord = Omit<SpeciesEntry, 'data'> & { data?: SpeciesData | string | null }

function parseData(data: SpeciesRecord['data']): SpeciesData | null {
  if (!data) return null
  if (typeof data === 'object') return data
  try { return JSON.parse(data) } catch { return null }
}

export async function listSpecies(signal: AbortSignal, category: string): Promise<SpeciesEntry[]> {
  const entries = await request<SpeciesRecord[]>(`/species?category=${encodeURIComponent(category)}`, { signal })
  return entries.map(entry => ({ ...entry, data: parseData(entry.data) }))
}
