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
