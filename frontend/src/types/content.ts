export interface SpeciesStat { label: string; value: string; wide?: boolean }
export interface SpeciesSectionItem { label: string; body: string }
export interface SpeciesSection {
  title: string
  body?: string
  intro?: string
  items?: SpeciesSectionItem[]
  /** chips: 条目渲染为可点选的术式卡（点击查看描述）；accordion: 条目渲染为可展开的手风琴行 */
  layout?: 'accordion' | 'chips'
}
export interface SpeciesData {
  stats?: SpeciesStat[]
  sections?: SpeciesSection[]
}
export interface SpeciesEntry {
  id: number
  title: string
  content: string | null
  data?: SpeciesData | null
}

export interface Artwork {
  id: number
  title: string
  image_url: string
  thumb_url?: string
  category?: string
  description?: string
  created_at?: string
}
