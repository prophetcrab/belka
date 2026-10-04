/**
 * 大书库 —— 前端 API 层
 *
 * 文章存于后端 archive_doc 表（以关键字组织，无分类层级）。
 * 数据用 seed 脚本或 POST /api/archive-docs 灌入，此处只负责读写。
 */

export interface ArchiveDoc {
  id: number
  code: string          // 编号，如 理·001（可留空）
  title: string
  keywords: string[]
  excerpt: string       // 摘要/首段，用于列表展示
  content: string       // 正文
  created_at?: string
  updated_at?: string
}

/** 新建/更新时提交的字段（id 由后端分配） */
export type ArchiveDocInput = Partial<Omit<ArchiveDoc, 'id' | 'created_at' | 'updated_at'>>

export interface KeywordCount {
  name: string
  count: number
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const json = await res.json()
  if (json.code !== 200) throw new Error(json.message || '请求失败')
  return json.data as T
}

/** 文章列表，可按关键字过滤 */
export function fetchDocs(keyword?: string): Promise<ArchiveDoc[]> {
  const q = keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''
  return request<ArchiveDoc[]>(`/api/archive-docs${q}`)
}

/** 关键字索引（含出现次数） */
export function fetchKeywords(): Promise<KeywordCount[]> {
  return request<KeywordCount[]>('/api/archive-keywords')
}

export function fetchDoc(id: number): Promise<ArchiveDoc> {
  return request<ArchiveDoc>(`/api/archive-docs/${id}`)
}

export function createDoc(body: ArchiveDocInput): Promise<{ id: number }> {
  return request<{ id: number }>('/api/archive-docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function updateDoc(id: number, body: ArchiveDocInput): Promise<null> {
  return request<null>(`/api/archive-docs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function deleteDoc(id: number): Promise<null> {
  return request<null>(`/api/archive-docs/${id}`, { method: 'DELETE' })
}
