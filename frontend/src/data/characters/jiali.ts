/** 嘉莉·迪耶海姆 */
import type { CharacterDetail } from './types'

const jiali: CharacterDetail = {
  id: 'jiali',
  portraits: [],
  basic: {
    name: '嘉莉·迪耶海姆',
    titles: ['卡兰谷地的耀阳', '第六游猎骑士队侍从骑士'],
    attrs: [
      { label: '年龄', value: '26岁' },
      { label: '出生年', value: '王庭历18013年' },
      { label: '种族', value: '特拉米斯人' },
      { label: '身高', value: '157cm' },
      { label: '体重', value: '53kg' },
      { label: '三围', value: '-' },
      { label: '魔力属性', value: '火' },
      { label: '魔导师等级', value: 'AA+' },
      { label: '魔力等级', value: 'AA' },
    ],
    certs: [
      { label: '元素师', value: 'AA' },
      { label: '空战骑士', value: 'A+' },
      { label: '战斗法师', value: 'A+' },
    ],
  },
  sections: [
    {
      id: 'roles',
      title: '帝国军职务',
      body: '',
      items: [
        '骑士团【卡兰谷地的耀阳】第六游猎骑士队侍从骑士',
        '特种巡航舰【星辰游侠】号指挥官',
      ],
    },
    {
      id: 'rank',
      title: '帝国军阶',
      body: '',
      items: [
        '军团一等勋士',
        '星界军一等勋士',
      ],
    },
    {
      id: 'bio',
      title: '个人简介',
      body: '外域世界【特拉米斯】出身，由于其魔法天赋被帝国一位魔导师所认可，并被收为弟子，之后辗转加入武装魔法航空队并成为航空魔导师，在艾莉卡组建第六游猎骑士队时，受邀成为侍从骑士，加入第六游猎骑士队。\n\n对于嘉莉的天赋来说，其魔法天赋本不足以支撑其进入强者如云的贝尔卡骑士团，但是其在战斗中所展现出的冷静和镇定对于这个新生的游猎骑士队来说格外重要，因此，艾莉卡破格邀请其进入第六游猎骑士队，负责特种巡航舰【星辰游侠】号的指挥和管理工作。',
    },
    {
      id: 'combat',
      title: '个人战斗风格',
      body: '以冷静沉着的战术判断和舰船指挥能力见长，在战斗中专注于星辰游侠号的战场调度与火力协调。',
    },
  ],
  equipment: [
    {
      id: 'equip',
      title: '魔装',
      subtitle: 'KN-MC-RN-LANA08/TINA 银火',
      intro: '专门为新手和入门者打造的魔装，其性能并不突出，着重优化操作难度和使用复杂度，属于接近于量产的魔装，也是银河中最容易获得的贝尔卡魔装之一（通常情况，魔装都被严格管理和限制流通，仅有极少数魔装流通于银河的魔法师市场）。\n\n其武装终端为两把重型左轮手枪，防护服则为轻便的现代风格装扮。',
      items: [
        {
          name: '银火双枪',
          code: '重型左轮手枪 ×2',
          desc: '两把重型左轮手枪，操作简单可靠，适合入门级魔导师快速上手。',
        },
        {
          name: '轻便防护服',
          code: '防护服',
          desc: '现代风格的轻便装扮，在保证基础防护能力的同时兼顾灵活性和舒适度。',
        },
      ],
    },
  ],
  timeline: [],
  quotes: [],
}

export default jiali
