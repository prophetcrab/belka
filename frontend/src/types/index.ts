/** 角色 */
export interface Character {
  id: number
  name: string
  title: string | null
  avatar_url: string | null
  element: string | null
  faction: string | null
  bio: string | null
  detail: string | null
  created_at: string
  updated_at: string
}

/** 世界观设定 */
export interface WorldSetting {
  id: number
  category: string
  title: string
  content: string | null
  sort_order: number
  created_at: string
}

/** 角色关系 */
export interface CharacterRelation {
  id: number
  character_id_a: number
  character_id_b: number
  relation_type: string | null
  description: string | null
  name_a: string
  name_b: string
}

/** 故事 */
export interface Story {
  id: number
  title: string
  summary: string | null
  content: string | null
  cover_url: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

/** 画廊 */
export interface GalleryItem {
  id: number
  title: string | null
  image_url: string
  category: string | null
  description: string | null
  character_id: number | null
  sort_order: number
  created_at: string
}

/** API 统一响应 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

/** 侧边栏模块配置 */
export interface ModuleConfig {
  id: string
  label: string
  route: string
  geometry: 'icosahedron' | 'octahedron' | 'torusKnot'
  color: string
  accentColor: string
}
