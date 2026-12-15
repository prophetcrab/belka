export type DistrictLabel = ReturnType<typeof districtLabel>

// 默认名称已经包含编号，只有单独命名的航区才需要在名称旁补上编号。
export function districtLabel(code: string, name?: string) {
  const fallback = '航区 ' + code
  return { code, name: name || fallback, named: !!name && name !== fallback }
}

function normalize(text: string) {
  return text.normalize('NFKC').replace(/[\s·]/g, '').toLowerCase()
}

// 搜索结果始终返回原始下标，避免把排序后的行号当成航区编号。
export function searchDistricts(cells: Pick<DistrictLabel, 'code' | 'name'>[], query: string) {
  const text = normalize(query)
  if (!text) return cells.map((_, i) => i)
  const digits = /^(?:航区)?(\d+)$/.exec(text)?.[1]
  const exact: number[] = [], prefix: number[] = [], partial: number[] = []
  cells.forEach(({ code, name }, index) => {
    const label = normalize(name)
    if (label === text || code + label === text || (digits && code && Number(code) === Number(digits))) {
      exact.push(index)
    } else if (label.startsWith(text) || (digits && (code.startsWith(digits) || code.replace(/^0+/, '').startsWith(digits)))) {
      prefix.push(index)
    } else if (label.includes(text) || (digits && code.includes(digits))) {
      partial.push(index)
    }
  })
  return [...exact, ...prefix, ...partial]
}
