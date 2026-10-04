/** 侧边栏模块配置 */
export interface ModuleConfig {
  id: string
  label: string
  route: string
  geometry: 'icosahedron' | 'octahedron' | 'torusKnot' | 'gallery'
  color: string
  accentColor: string
  /** 大书库文章编号：点击该模块时跳转大书库并打开对应文章（如 '史·023'） */
  docCode?: string
}
