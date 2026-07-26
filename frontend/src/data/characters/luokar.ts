/** 洛卡尔·布雷特 */
import type { CharacterDetail } from './types'

const luokar: CharacterDetail = {
  id: 'luokar',
  portraits: [],
  basic: {
    name: '洛卡尔·布雷特',
    titles: ['卡兰谷地的耀阳', '第六游猎骑士队骑士学徒'],
    attrs: [
      { label: '年龄', value: '22岁' },
      { label: '出生年', value: '王庭历18017年' },
      { label: '种族', value: '贝尔卡人' },
      { label: '身高', value: '162cm' },
      { label: '体重', value: '51kg' },
      { label: '三围', value: '-' },
      { label: '魔力属性', value: '风' },
      { label: '魔导师等级', value: 'AA' },
      { label: '魔力等级', value: 'A' },
    ],
    certs: [
      { label: '魔导骑士', value: 'AA+' },
      { label: '战斗法师', value: 'AA+' },
      { label: '奥术师', value: 'A' },
    ],
  },
  sections: [
    {
      id: 'roles',
      title: '帝国军职务',
      body: '',
      items: [
        '骑士团【卡兰谷地的耀阳】第六游猎骑士队骑士学徒',
      ],
    },
    {
      id: 'rank',
      title: '帝国军阶',
      body: '',
      items: [
        '军团一等勋士',
        '星界军三等勋士',
      ],
    },
    {
      id: 'bio',
      title: '个人简介',
      body: '出身于漩涡星区艾拉维克行星的小贵族【布雷特】家族，天赋异禀的双子姐妹中的妹妹，擅长近身作战与格斗战，空战天赋优秀，在加入骑士团【卡兰谷地的耀阳】后成为当代最可能成为正式骑士的骑士学徒。性格开朗阳光，敢作敢当，擅长配合魔法的近身格斗战和突击战。',
    },
    {
      id: 'combat',
      title: '个人战斗风格',
      body: '擅长配合魔法的近身格斗战和突击战，空战天赋突出，以风属性魔力驱动高速机动，结合复合武器组进行灵活多变的近距离猎杀。',
    },
  ],
  equipment: [
    {
      id: 'equip',
      title: '魔装',
      subtitle: 'KN-MC-RN-M1403/ATUNAS 遗忘者的祷告',
      intro: '在制造完成后便因适配度问题而被封存的魔装，其武装结构为由多种魔法武器（斧头，长刀，短枪，匕首）所组成的复合武器组，虽然性能称得上优秀，其过于极端的对单猎杀设计和过高的格斗技巧要求导致在洛卡尔之前没有骑士愿意选择这件魔装。防护服为如同女仆装一般的黑白色短裙。',
      items: [
        {
          name: '复合武器组',
          code: '斧/长刀/短枪/匕首',
          desc: '由多种魔法武器组成的复合武装，专为对单猎杀而设计，对使用者的格斗技巧要求极高。',
        },
        {
          name: '黑白色短裙防护服',
          code: '防护服',
          desc: '如同女仆装一般的黑白色短裙，兼顾防护性能与灵活动作。',
        },
      ],
    },
  ],
  timeline: [],
  quotes: [],
}

export default luokar
