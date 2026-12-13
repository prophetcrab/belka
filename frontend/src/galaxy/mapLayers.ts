import { useEffect, useState } from 'react'

export const names = { nation: '国家', region: '星区', district: '航区', route: '航道', world: '世界' }
export type Layer = keyof typeof names
export type Filterable = 'district' | 'route'
export type Filters = Record<Filterable, string[]>

export function useMapLayers() {
  const [layers, setLayers] = useState({ nation: false, region: true, district: false, route: false, world: false })
  const [filters, setFilters] = useState<Filters>({ district: [], route: [] })
  // 默认跟随航区或航道。手动切换后，世界图层单独控制。
  const [autoWorld, setAutoWorld] = useState(true)
  function toggle(layer: Layer) {
    if (layer === 'world') setAutoWorld(false)
    setLayers(prev => {
      const next = { ...prev, [layer]: !prev[layer] }
      if (autoWorld && layer !== 'world') next.world = next.district || next.route
      return next
    })
  }
  function filter(layer: Filterable, id: string | null) {
    setFilters(prev => {
      const ids = prev[layer]
      const next = !id ? [] : ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]
      return { ...prev, [layer]: next }
    })
  }
  return { layers, filters, toggle, filter }
}

/** 图层挂载后按需读取，卸载时取消请求。 */
export function useLayerData<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/' + path, { signal: controller.signal }).then(r => r.json()).then(result => {
      if (!controller.signal.aborted && result.code === 200) setData(result.data)
    }).catch(e => { if (!controller.signal.aborted) console.warn('图层读取失败', path, e) })
    return () => controller.abort()
  }, [path])
  return data
}
