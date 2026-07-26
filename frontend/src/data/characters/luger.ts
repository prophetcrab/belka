/** 鲁格尔·提姆·埃莱萨 */
import type { CharacterDetail } from './types'

const luger: CharacterDetail = {
  id: 'luger',
  portraits: [],
  basic: {
    name: '鲁格尔·提姆·埃莱萨',
    titles: ['卡兰谷地的耀阳', '第一游猎骑士队副队长', '帝国意志'],
    attrs: [
      { label: '年龄', value: '98岁' },
      { label: '出生年', value: '王庭历17941年' },
      { label: '种族', value: '格罗古特人' },
      { label: '身高', value: '277cm' },
      { label: '体重', value: '302kg' },
      { label: '三围', value: '-' },
      { label: '魔力属性', value: '光' },
      { label: '魔导师等级', value: 'SS' },
      { label: '魔力等级', value: 'SS' },
    ],
    certs: [
      { label: '战斗法师', value: 'SS+' },
      { label: '魔导骑士', value: 'S+' },
      { label: '元素法师', value: 'S+' },
      { label: '正统法师', value: 'S+' },
    ],
  },
  sections: [
    {
      id: 'roles',
      title: '帝国军职务',
      body: '',
      items: [
        '骑士团【卡兰谷地的耀阳】第一游猎骑士队【帝国意志】副队长',
        '元帅院作战规划总局魔法作战特别顾问',
        '王庭巡防营425营指挥使',
      ],
    },
    {
      id: 'nobility',
      title: '爵位',
      body: '',
      items: [
        '特鲁西克公爵 · 封号公爵',
        '莱拉尔公爵 · 封号公爵',
      ],
    },
    {
      id: 'rank',
      title: '帝国军阶',
      body: '',
      items: [
        '军团一等勋尉',
        '星界军一等勋尉',
      ],
    },
    {
      id: 'bio',
      title: '个人简介',
      body: '帝国功勋卓著的老牌游猎骑士，在骑士团【卡兰谷地的耀阳】服役超过七十年，擅长使用雷电系的战斗魔法，以极强的正面战斗能力著称的帝国骑士。\n\n出身外域世界格罗古特的格罗人类帝国，身形极为高大魁梧，战斗风格直白粗犷，作为第一游猎骑士队的副队长，担任小队前卫的角色。',
    },
    {
      id: 'combat',
      title: '个人战斗风格',
      body: '以雷电属性魔力驱动的直白粗犷正面战斗，担任第一游猎骑士队前卫。擅长以大开大合的重击配合雷电的爆发力摧毁敌方阵线。',
    },
  ],
  equipment: [
    {
      id: 'equip',
      title: '魔装',
      subtitle: 'KN-MC-RN-M099/Dax 轰雷',
      intro: '由长柄大刀和重盾组成的重火力魔装，对使用者的正面作战能力增幅极强。',
      items: [
        {
          name: '轰雷大刀',
          code: '长柄大刀',
          desc: '配合雷电属性魔力的重型长柄大刀，以大开大合的斩击配合雷电爆发力摧毁敌方防线。',
        },
        {
          name: '重盾',
          code: '防护盾',
          desc: '与长柄大刀配套的重型护盾，兼顾防御与正面冲击能力。',
        },
      ],
    },
  ],
  timeline: [],
  quotes: [],
}

export default luger
