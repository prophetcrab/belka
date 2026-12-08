/** 骑士团/势力的左侧菜单结构。放在模块级：原来的写法每次渲染都重建对象。 */

  // 各骑士团左侧菜单配置
  export const knightMenuConfig: Record<string, { topItems: string[]; subMenus: Record<string, string[]> }> = {
    k_yang: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '游猎骑士队'],
      subMenus: {
        '游猎骑士队': ['帝国意志', '天穹之鹰', '永恒之盾', '天威猎刃', '耀阳之剑', '星辰游侠'],
      },
    },
    k_rong: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '守护骑士'],
      subMenus: {},
    },
    k_busi: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '游猎骑士队'],
      subMenus: {
        '游猎骑士队': ['深渊回声', '微光侍者'],
      },
    },
  }

  // 势力菜单配置
  export const factionMenuConfig: Record<string, { topItems: string[]; subMenus: Record<string, string[]> }> = {
    f_belka: {
      topItems: ['势力概述'],
      subMenus: {},
    },
    f_ragul: {
      topItems: ['势力概述'],
      subMenus: {},
    },
    f_cloud: {
      topItems: ['势力概述'],
      subMenus: {},
    },
  }

export type MenuConfig = { topItems: string[]; subMenus: Record<string, string[]> }
