import { useEffect, useMemo, useState } from 'react'
import { regionDistricts } from '../../api/map'
import { districtCount } from '../../data/districts'
import { useResource } from '../../hooks/useResource'
import type { District, StarRegion } from '../../types/map'
import type { PlannedCell } from './districtPlan'
import type { DistrictSpace } from './districtSpace'
import { labelPoint, type Cell } from './mapGeometry'
import { districtLabel, type DistrictLabel } from './searchDistricts'

export type DistrictCell = Cell & DistrictLabel & { record?: District; space?: DistrictSpace }

// 手绘航区直接读取边界，空间分区在工作线程生成，再按 cell_index 关联档案。
export function useDistrictPlan(region?: StarRegion) {
  const { data, error } = useResource(regionDistricts, region?.id ?? null)
  const [plan, setPlan] = useState<{ outline: number[][]; cells: PlannedCell[] | null }>()
  const count = region ? districtCount(region.id) : 0
  useEffect(() => {
    if (!region || !count) return
    const outline = region.controlPoints
    const worker = new Worker(new URL('./planWorker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<PlannedCell[]>) => {
      setPlan({ outline, cells: data })
      worker.terminate()
    }
    worker.onerror = () => {
      setPlan({ outline, cells: null })
      worker.terminate()
    }
    worker.postMessage({ outline, count })
    return () => worker.terminate()
  }, [region, count])

  return useMemo<{ cells: DistrictCell[]; message?: string }>(() => {
    if (!region) return { cells: [] }
    if (!count) {
      const cells = (data ?? []).filter(d => d.drawn && d.vertices.length >= 3)
        .map(record => ({
          ...labelPoint(record.vertices), ...districtLabel('', record.name), polygon: record.vertices, record,
        }))
      return { cells, message: cells.length ? '' : error ? '航区资料加载失败' : data ? '暂无航区边界' : '正在读取航区' }
    }
    if (plan?.outline !== region.controlPoints) return { cells: [], message: '正在生成航区地图' }
    if (!plan.cells) return { cells: [], message: '无法生成航区地图，请检查星区边界' }
    const records = new Map(data?.map(d => [d.cell_index, d]))
    const cells = plan.cells.map((cell, index) => {
      const record = records.get(index)
      const code = String(index + 1).padStart(3, '0')
      return { ...cell, ...districtLabel(code, record?.name), record }
    })
    return { cells, message: error ? '离线 · 仅显示航区编号' : '' }
  }, [count, data, error, plan, region])
}
