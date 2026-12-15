/** 侧边栏模块配置 */
export interface ModuleConfig {
  id: string
  label: string
  route: string
  geometry: 'icosahedron' | 'octahedron' | 'torusKnot' | 'gallery' | 'government' | 'map' | 'bulletin' | 'hierarchy'
  color: string
  accentColor: string
}
