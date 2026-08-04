/** 侧边栏模块配置 */
export interface ModuleConfig {
  id: string
  label: string
  route: string
  geometry: 'icosahedron' | 'octahedron' | 'torusKnot'
  color: string
  accentColor: string
}
