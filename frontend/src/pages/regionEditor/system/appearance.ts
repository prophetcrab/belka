import type { AsteroidBelt, Satellite, Structure } from '../../../types/map.ts'

export function bodyTypeLabel(type: string, cityType?: string) {
  return type === '都市' && cityType === '都市世界' ? cityType : type
}

export function beltPosition(after: number) {
  return after ? '第 ' + after + ' 轨道外' : '恒星外围'
}

export function bodyStats(body: Satellite) {
  const rows: [string, string][] = [
    ['直径', body.diameter && diameterLabel(body.diameter)],
    ['温度', body.tempRange && body.tempRange + '°C'],
    ['宜居性', body.habitability],
    ['人口', body.population],
    ['魔力浓度', body.magicDensity && body.magicDensity + ' mu'],
    ['魔力属性', body.magicAttribute],
    ['城市类型', body.cityType],
  ]
  return rows.filter(([, value]) => value)
}

export const structures: Record<Structure, { tint: string; icon: string }> = {
  太空港: { tint: '#6edbff', icon: 'M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 10l3-2 3 2v4l-3 2-3-2Z' },
  居住体: { tint: '#79edaf', icon: 'M12 3a9 9 0 1 0 .01 0M12 6a6 6 0 1 0 .01 0M12 6v6l5 3m-5-3-5 3' },
  海军舰队基地: { tint: '#ff8d75', icon: 'M10 21V6l2-4 2 4v15ZM6 7v12M3 10v6M18 7v12M21 10v6M3 13h18' },
  轨道船坞: { tint: '#ffaf61', icon: 'M3 3v18h18V3h-4v14H7V3ZM3 8h4m10 0h4M3 13h4m10 0h4' },
  恒星能源站: { tint: '#ffda75', icon: 'M2 5h6v14H2ZM16 5h6v14h-6ZM2 12h20M12 7v10M5 5v14M19 5v14' },
  深空观测站: { tint: '#caafff', icon: 'M4 5a10.6 10.6 0 0 0 15 15ZM10 14l8-8M16 4l4 4M2 22l5-5M2 18l4 4' },
}

export const minerals: Record<AsteroidBelt['material'], string[]> = {
  硅酸岩: ['#d7ad8d', '#9d765e', '#ffe1be', '#bba694'],
  金属: ['#cdd9ec', '#8297b9', '#f2cd91', '#e7ebfa'],
  水冰: ['#96e7ff', '#74b9ff', '#eefcff', '#b0efff'],
  碳质: ['#938590', '#645865', '#b29d93', '#786878'],
  晶簇: ['#dea2ff', '#8868ef', '#ffe3ff', '#75eeff'],
  混合: ['#f2cf8c', '#8fdcff', '#df9070', '#c8b9ff', '#b8d2d7'],
}

// 旧档案中直径为自由文本。保留原始输入，仅将可辨认的正值用于示意图。
export function diameterKm(text?: string) {
  const raw = text?.normalize('NFKC').trim().replace(/\s+/g, '')
  const match = raw?.match(/^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?)(万|亿)?(km|公里|千米|m|米)?$/i)
  if (!match) return
  const n = Number(match[1].replace(/,/g, '')) * (match[2] === '万' ? 1e4 : match[2] === '亿' ? 1e8 : 1)
  const km = /^(m|米)$/i.test(match[3]) ? n / 1000 : n
  if (km > 0 && Number.isFinite(km)) return km
}

export function previewRadius(kind: 'star' | 'planet' | 'moon', text: string | undefined, fallback: number) {
  const km = diameterKm(text)
  if (!km) return fallback
  // 分别压缩恒星、行星和卫星的数量级，极值平滑趋近边界。
  if (kind === 'star') return .84 + .26 * Math.tanh(Math.log10(km / 1e6) * .9)
  if (kind === 'moon') return .135 + .055 * Math.tanh(Math.log10(km / 2500))
  return .45 + .21 * Math.tanh(Math.log10(km / 14000))
}

export function diameterLabel(value: string) {
  return diameterKm(value) && /[\d万亿]$/.test(value.trim()) ? value + ' km' : value
}
