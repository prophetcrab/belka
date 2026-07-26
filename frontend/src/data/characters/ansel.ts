/** 安塞尔·布雷特 */
import type { CharacterDetail } from './types'

const ansel: CharacterDetail = {
  id: 'ansel',
  portraits: [],
  basic: {
    name: '安塞尔·布雷特',
    titles: ['卡兰谷地的耀阳', '第六游猎骑士队骑士学徒'],
    attrs: [
      { label: '年龄', value: '22岁' },
      { label: '出生年', value: '王庭历18017年' },
      { label: '种族', value: '贝尔卡人' },
      { label: '身高', value: '166cm' },
      { label: '体重', value: '55kg' },
      { label: '三围', value: '-' },
      { label: '魔力属性', value: '光' },
      { label: '魔导师等级', value: 'A+' },
      { label: '魔力等级', value: 'A+' },
    ],
    certs: [
      { label: '元素师', value: 'AA+' },
      { label: '奥术师', value: 'A+' },
      { label: '狙击术士', value: 'A+' },
      { label: '战斗法师', value: 'B' },
    ],
  },
  sections: [
    {
      id: 'roles',
      title: '帝国军职务',
      body: '',
      items: [
        '骑士团【卡兰谷地的耀阳】第六游猎骑士队骑士学徒',
        '快速作战司令部魔法战斗教导队第3大队第1中队战技顾问',
      ],
    },
    {
      id: 'rank',
      title: '帝国军阶',
      body: '',
      items: [
        '一等军团勋士',
        '三等星界军勋士',
      ],
    },
    {
      id: 'bio',
      title: '个人简介',
      body: '出身于漩涡星区艾拉维克行星的小贵族家族【布雷特】家族，天赋异禀的双子姐妹中的姐姐，凭借自身天赋和实力被王庭所选中，加入骑士团【卡兰谷地的耀阳】成为骑士学徒。\n\n性格沉稳冷静，作为第六游猎骑士队骑士学徒中的指挥位担当。与妹妹洛卡尔·布雷特同为双子姐妹，性格互补——安塞尔沉稳内敛，洛卡尔开朗阳光。',
    },
    {
      id: 'combat',
      title: '个人战斗风格',
      body: '以远距离狙击和大威力对单攻击为核心，凭借光属性魔力进行高精度远程打击。沉稳冷静的性格使其在战场中能够保持精准判断，作为学徒组的指挥位协调后方火力支援。',
    },
  ],
  equipment: [
    {
      id: 'equip',
      title: '魔装',
      subtitle: 'KN-MC-RN-M192/Atalas 星之矢',
      intro: '帝国宝库中库存的知名魔装之一，在制造时曾经一口气制造了十二把，在后来的历任使用者手中损毁了九把，目前还有三把存世，其中第二号机便在安塞尔手中。\n\n性能上特化远距离精准攻击和大威力破坏效果，一击能够轻易摧毁一座城市。武器终端为一支华丽的复古栓动狙击枪，防护服为如同女仆装一样的黑白色长裙。',
      items: [
        {
          name: '星之矢',
          code: '复古栓动狙击枪',
          desc: '特化远距离精准攻击和大威力破坏效果，一击足以轻易摧毁一座城市，十二把中仅存三把之一。',
        },
        {
          name: '黑白色长裙防护服',
          code: '防护服',
          desc: '如同女仆装一样的黑白色长裙，优雅与防护兼备。',
        },
      ],
    },
  ],
  timeline: [],
  quotes: [],
}

export default ansel
