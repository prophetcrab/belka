import regions from '../../../shared/map/regions.json' with { type: 'json' }
import borders from '../../../shared/map/regionBorders.json' with { type: 'json' }

// 负号表示反向使用邻区的边。相邻路径共用端点，每段只取起点和中间点。
const paths: Record<string, number[][]> = borders.paths
function outline(id: keyof typeof borders.regions) {
  return borders.regions[id].flatMap(key =>
    key.startsWith('-') ? paths[key.slice(1)].slice(1).reverse() : paths[key].slice(0, -1))
}

/** 离线星图只保留内容与几何，配色由渲染层合并。 */
const ids = Object.keys(regions) as (keyof typeof regions)[]

export const STAR_REGIONS = ids.map(id => ({
  id,
  nationId: 'belka',
  ...regions[id],
  controlPoints: outline(id),
}))

/** 初始数据使用英文标识，地图编辑器保存的国家也可能以中文国名为标识。 */
export function isBelkaRegion({ nationId }: { nationId: string }) {
  return nationId === 'belka' || nationId === '贝尔卡帝国'
}
