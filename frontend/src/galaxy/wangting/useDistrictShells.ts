import { useEffect, useMemo, useState } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { districtCount } from '../../data/districts'
import type { StarRegion } from '../../types/map'
import type { ShellInput, ShellResult } from './shellWorker'

type Model = { outline: number[][]; geometry: BufferGeometry }

export function useDistrictShells(regions: StarRegion[], enabled: boolean, filter: string[]) {
  const [models, setModels] = useState(new Map<string, Model>())
  const requested = useMemo(() => enabled ? regions.filter(r =>
    districtCount(r.id) && r.controlPoints.length >= 3 && (!filter.length || filter.includes(r.id))
  ) : [], [regions, enabled, filter])

  useEffect(() => {
    const inputs: ShellInput[] = requested.filter(r => models.get(r.id)?.outline !== r.controlPoints)
      .map(r => ({ id: r.id, outline: r.controlPoints, count: districtCount(r.id) }))
    if (!inputs.length) return
    const worker = new Worker(new URL('./shellWorker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<ShellResult[]>) => {
      worker.terminate()
      if (!data.length) return
      const next = new Map(models)
      for (const { id, attributes } of data) {
        const geometry = new BufferGeometry()
        for (const { name, array, size } of attributes) {
          geometry.setAttribute(name, new BufferAttribute(array, size))
        }
        geometry.computeBoundingBox()
        next.set(id, { geometry, outline: inputs.find(input => input.id === id)!.outline })
      }
      setModels(next)
    }
    worker.onerror = event => {
      worker.terminate()
      console.warn('航区生成失败', event.message)
    }
    worker.postMessage(inputs)
    return () => worker.terminate()
  }, [requested, models])

  // 三维航区就绪后才隐藏对应的二维底图，避免加载时出现空白。
  const visibleIds = useMemo(() => new Set(requested
    .filter(r => models.get(r.id)?.outline === r.controlPoints).map(r => r.id)), [requested, models])
  return { models, visibleIds }
}
