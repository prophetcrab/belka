import counts from '../../../shared/map/districtCounts.json' with { type: 'json' }

// 与预览的「块间距」一致，只在绘制时向各自的生成点收缩。
export const DISTRICT_GAP = 0.05

export function districtCount(regionId: string): number {
  return Object.hasOwnProperty.call(counts, regionId) ? counts[regionId as keyof typeof counts] : 0
}
