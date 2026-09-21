/** 大书库档案数据 —— 一级主词条（分类）与二级条目 */

export interface ArchiveEntry {
  title: string
  note?: string
}

export interface ArchiveGroup {
  id: string
  name: string
  entries: ArchiveEntry[]
}

export interface ArchiveCategory {
  id: string
  code: string      // 总目编号 01-07
  char: string      // 卷宗字号（史·001）
  name: string
  en: string
  glyph: string
  groups: ArchiveGroup[]
}

export const CATEGORIES: ArchiveCategory[] = [
  {
    id: 'world', code: '01', char: '理', name: '世界之理', en: 'MAGIC & ORDER', glyph: '◈',
    groups: [
      { id: 'magic', name: '魔法体系', entries: [{ title: '银河魔法流派' }, { title: '贝尔卡魔法' }, { title: '魔力和魔力属性' }] },
      { id: 'knight', name: '骑士与魔装', entries: [{ title: '骑士' }, { title: '魔装' }] },
      { id: 'frame', name: '星海坐标', entries: [{ title: '贝尔卡银河 M34' }] },
    ],
  },
  {
    id: 'empire', code: '02', char: '史', name: '帝国志', en: 'THE EMPIRE', glyph: '⌘',
    groups: [
      { id: 'lang', name: '语言与历法', entries: [{ title: '贝尔卡书面语' }, { title: '贝尔卡计时制' }] },
      { id: 'admin', name: '行政体系', entries: [{ title: '贝尔卡帝国货币体系' }, { title: '贝尔卡贵族体系' }, { title: '贝尔卡行政体制' }] },
      { id: 'army', name: '军事建制', entries: [{ title: '武装魔法航空队设定' }, { title: '帝国军事装备' }, { title: '帝国星界军设定' }, { title: '帝国军团设定' }, { title: '帝国骑士设定' }] },
      { id: 'capital', name: '主星与疆域', entries: [{ title: '贝尔卡主星' }] },
    ],
  },
  {
    id: 'species', code: '03', char: '族', name: '万族志', en: 'SPECIES', glyph: '✦',
    groups: [
      { id: 'wise', name: '智慧物种', entries: [{ title: '贝尔卡人' }, { title: '芬里尔冬巫' }, { title: '云霄人' }, { title: '拉古尔人' }] },
    ],
  },
  {
    id: 'artifact', code: '04', char: '器', name: '器物谱', en: 'ARTIFACTS', glyph: '⌬',
    groups: [
      { id: 'gear', name: '魔装与魔导器', entries: [{ title: '魔装形制' }, { title: '装配式魔导器' }, { title: '联合魔导作战体系' }] },
    ],
  },
  {
    id: 'chart', code: '05', char: '图', name: '星海航图', en: 'STELLAR CHART', glyph: '◎',
    groups: [
      { id: 'region', name: '星区与航区', entries: [{ title: '王庭星区' }, { title: '引航星区' }, { title: '芬里尔航区' }] },
      { id: 'body', name: '重要天体', entries: [{ title: '天庭构造体' }, { title: '芬里尔主星' }] },
    ],
  },
  {
    id: 'tech', code: '06', char: '技', name: '万象技术', en: 'TECHNOLOGY', glyph: '⬡',
    groups: [
      { id: 'general', name: '通用技术', entries: [{ title: '超光速航行技术' }, { title: '亚位面折叠引擎' }] },
      { id: 'war', name: '战史纪要', entries: [{ title: '第三次贝尔卡战争' }] },
    ],
  },
  {
    id: 'misc', code: '07', char: '遗', name: '群星拾遗', en: 'MISCELLANY', glyph: '❖',
    groups: [
      { id: 'notes', name: '散篇', entries: [{ title: '泰坦族残卷' }, { title: '行星时代：隐秘战争的一角' }] },
    ],
  },
]

export function categoryVolumes(c: ArchiveCategory): number {
  return c.groups.reduce((a, g) => a + g.entries.length, 0)
}

export const TOTAL_VOLUMES = CATEGORIES.reduce((a, c) => a + categoryVolumes(c), 0)
