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

// ===== 首页新类型 =====

/** 银河风格 ID */
export type GalaxyStyleId = 'realistic' | 'cyberpunk' | 'fantasy'

/** 银河风格预设参数 */
export interface GalaxyPreset {
  id: GalaxyStyleId
  label: string
  /** 核心颜色 */
  coreColor: string
  coreGlowColor: string
  /** 旋臂粒子色阶（内→外） */
  armColors: [string, string, string]
  /** 背景底色 */
  bgColor: string
  /** 粒子总数 */
  particleCount: number
  /** 旋臂数量 */
  armCount: number
  /** 旋臂缠绕程度 0.3~0.6 */
  spiralTightness: number
  /** Bloom 强度 */
  bloomIntensity: number
  /** Bloom 半径 */
  bloomRadius: number
  /** 星云粒子色 */
  nebulaColor: string
  /** 星云粒子数 */
  nebulaCount: number
  /** 特效模式 */
  effectMode: 'nebula' | 'grid' | 'sparkles'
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
