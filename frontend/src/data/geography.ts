/** 地理自然类型（数据已迁移至后端 API） */

export interface GeographySection {
  title: string
  body: string
  items?: string[]
}

export interface GeographyData {
  id: string
  name: string
  subtitle: string
  description: string
  stats: { label: string; value: string }[]
  sections: GeographySection[]
}
