/**
 * 大书库档案数据 —— 一级主词条（分类）与二级条目
 *
 * 【当前状态】刻意留空。
 *   分类与词条由使用者自行编入；填入后页面会自动恢复一级文件夹墙
 *   与二级条目索引，无需改动 LibraryPage.tsx。
 *
 * 【如何填】按 ArchiveCategory 结构往 CATEGORIES 里补充即可：
 *
 *   {
 *     id: 'world',            // 唯一标识（用于展开状态与“其他分类”跳转）
 *     code: '01',             // 顶签上的总目编号
 *     char: '理',             // 二级条目编号前缀（理·001）
 *     name: '世界之理',        // 卷宗名
 *     en: 'MAGIC & ORDER',    // 副题（顶栏与二级标题右侧小字）
 *     groups: [
 *       {
 *         id: 'magic',
 *         name: '魔法体系',
 *         entries: [{ title: '银河魔法流派' }, { title: '贝尔卡魔法' }],
 *       },
 *     ],
 *   }
 */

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
  groups: ArchiveGroup[]
}

/** 一级主词条。留空时页面显示「库中暂无卷宗」空态。 */
export const CATEGORIES: ArchiveCategory[] = []

export function categoryVolumes(c: ArchiveCategory): number {
  return c.groups.reduce((a, g) => a + g.entries.length, 0)
}

export const TOTAL_VOLUMES = CATEGORIES.reduce((a, c) => a + categoryVolumes(c), 0)
