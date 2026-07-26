/** 角色详情共享类型 */

export interface CharacterPortrait {
  src: string      // public 目录下的路径
  label?: string   // 图片标注，如"立绘"、"日常服"
}

export interface CharacterInfoKV {
  label: string
  value: string
}

export interface CharacterBasicInfo {
  name: string
  titles: string[]           // 副标题 / 头衔
  attrs: CharacterInfoKV[]   // 关键属性，如年龄、身高、等级
  certs: CharacterInfoKV[]   // 职业认证
}

export interface CharacterSection {
  id: string
  title: string              // 卡片标题，如"个人简介"、"魔装"
  subtitle?: string          // 卡片副标题，如"月之影"
  body: string               // 正文（纯文本，支持 \n）
  items?: string[]           // 列表项，逐行展示
}

export interface CharacterEquipmentItem {
  name: string
  code?: string
  desc: string
}

export interface CharacterEquipment {
  id: string
  title: string
  subtitle?: string
  intro?: string             // 介绍性文字
  items: CharacterEquipmentItem[]
}

export interface CharacterTimelineEvent {
  year: number
  age: number
  event: string
}

export interface CharacterQuote {
  text: string
  context?: string           // 说话场景 / 脚注
}

export interface CharacterDetail {
  id: string
  portraits: CharacterPortrait[]
  basic: CharacterBasicInfo
  sections: CharacterSection[]      // 通用分区（简介、战斗风格等）
  appendix?: CharacterSection[]    // 附录（渲染在魔装之后、台词之前）
  equipment: CharacterEquipment[]
  timeline: CharacterTimelineEvent[]
  quotes: CharacterQuote[]
}
