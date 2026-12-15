import type { ArchiveDoc, ArchiveDocInput, KeywordCount } from '../types/archive'
import { request } from './client.ts'

/** 文章列表，可按关键字过滤 */
export function fetchDocs(keyword?: string, signal?: AbortSignal): Promise<ArchiveDoc[]> {
  const q = keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''
  return request<ArchiveDoc[]>(`/archive-docs${q}`, { signal })
}

/** 关键字索引（含出现次数） */
export function fetchKeywords(signal?: AbortSignal): Promise<KeywordCount[]> {
  return request<KeywordCount[]>('/archive-keywords', { signal })
}

export function fetchDoc(id: number): Promise<ArchiveDoc> {
  return request<ArchiveDoc>(`/archive-docs/${id}`)
}

export function createDoc(body: ArchiveDocInput): Promise<{ id: number }> {
  return request<{ id: number }>('/archive-docs', {
    method: 'POST',
    body,
  })
}

export function updateDoc(id: number, body: ArchiveDocInput): Promise<null> {
  return request<null>(`/archive-docs/${id}`, {
    method: 'PUT',
    body,
  })
}

export function deleteDoc(id: number): Promise<null> {
  return request<null>(`/archive-docs/${id}`, { method: 'DELETE' })
}
