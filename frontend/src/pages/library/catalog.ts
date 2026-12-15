import type { ArchiveDoc } from '../../types/archive'

// 馆藏编号仍用原值关联旧链接，只有显示和检索使用展开后的名称。
export function archiveReference(code: string) {
  const match = /^([技史])·(\d+)$/.exec(code.trim())
  if (!match) return { collection: '馆藏档案', number: code.trim() }
  return {
    collection: match[1] === '技' ? '技术档案' : '历史档案',
    number: '第 ' + match[2] + ' 号',
  }
}

const normalize = (value: string) => value.normalize('NFKC').toLowerCase()

export interface SearchSnippet {
  before: string
  hit: string
  after: string
}

function snippet(text: string, start: number, length: number): SearchSnippet {
  const end = start + length
  const left = Math.max(0, start - 12)
  const right = end + 80
  return {
    before: (left ? '…' : '') + text.slice(left, start),
    hit: text.slice(start, end),
    after: text.slice(end, right) + (right < text.length ? '…' : ''),
  }
}

export function searchCatalog(docs: ArchiveDoc[], query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const snippets = new Map<ArchiveDoc, SearchSnippet>()
  const matches = terms.length ? docs.filter(doc => {
    const { collection, number } = archiveReference(doc.code)
    const fields = [doc.title, ...doc.keywords, doc.code, collection, number.replace(/\s/g, '')]
    const metadata = normalize(fields.join('\n'))
    const [hit, ...remaining] = terms.filter(term => !metadata.includes(term))
    if (!hit) return true

    // 正文和摘要分别匹配，避免正文末尾的片段拼上重复摘要。
    const parts = [doc.content, doc.excerpt].filter(Boolean).map(source => ({ source, text: normalize(source) }))
    const first = parts.find(part => part.text.includes(hit))
    if (!first || !remaining.every(term => parts.some(part => part.text.includes(term)))) return false
    const { source, text } = first
    const start = text.indexOf(hit)
    // 兼容字符展开后索引可能偏移，此时用归一化后的文本截取片段。
    const display = normalize(source.slice(start, start + hit.length)) === hit ? source : text
    snippets.set(doc, snippet(display, start, hit.length))
    return true
  }) : docs

  // 在左侧选中某个关键词之前统计命中数，方便直接切换到相邻的检索结果。
  const counts = new Map<string, number>()
  for (const doc of matches) {
    for (const name of doc.keywords) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const index = Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
  return { matches, index, terms, snippets }
}

export function entryKeywords(keywords: string[], active: string | null, terms: string[]) {
  // 匹配的词排在前面，避免检索到的词恰好被省略。
  const priority = (name: string) => name === active ? 2 : terms.some(term => normalize(name).includes(term)) ? 1 : 0
  return [...keywords].sort((a, b) => priority(b) - priority(a)).slice(0, 3)
}
