/** 骑士团数据（写死，方便随时修改） */

export interface KnightOrg {
  label: string
  count: number
  note?: string
}

export interface KnightData {
  id: string
  name: string
  established: string
  description: string
  base?: string
  org: KnightOrg[]
  total: number
}

const KNIGHTS: Record<string, KnightData> = {
  k_yang: {
    id: 'k_yang',
    name: '卡兰谷地的耀阳',
    established: '王庭历1年',
    description: '王庭世界的守护军，最古老的骑士团，被誉为【贝尔卡禁卫】',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 4 },
      { label: '领主骑士', count: 12 },
      { label: '游猎骑士队', count: 6, note: '每队4人，总计24人' },
    ],
    total: 41,
  },
  k_rong: {
    id: 'k_rong',
    name: '荣光月桂',
    established: '王庭历147年',
    description: '驻扎于贝尔卡卫星【索斯】的骑士团，三大王庭骑士团之一，擅长高速机动和独立作战，与卡兰谷地的耀阳一同被称为【贝尔卡双刃】。',
    base: '贝尔卡卫星·索斯',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 3 },
      { label: '领主骑士', count: 18 },
      { label: '守卫骑士', count: 8 },
    ],
    total: 30,
  },
  k_take: {
    id: 'k_take',
    name: '塔克什多尔的猎犬',
    established: '王庭历160年',
    description: '驻扎于王庭世界的骑士团，三大王庭骑士团之一，擅长暗杀、镇压、潜伏、破坏和情报等隐秘行动。',
    base: '王庭世界',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 4 },
      { label: '领主骑士', count: 4 },
      { label: '隐秘骑士队', count: 4, note: '每队4人，总计16人' },
      { label: '游猎骑士队', count: 8, note: '每队4人，总计32人' },
    ],
    total: 57,
  },
  k_busi: {
    id: 'k_busi',
    name: '不死勇士',
    established: '王庭历297年',
    description: '在克拉尼斯战役后被授予荣耀之名的骑士团，以克拉尼斯星系为母星系，擅长舰队作战和太空战。',
    base: '克拉尼斯星系',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 6 },
      { label: '领主骑士', count: 24 },
      { label: '游猎骑士队', count: 6, note: '每队4人，总计24人' },
    ],
    total: 55,
  },
  k_gray: {
    id: 'k_gray',
    name: '灰烬使者',
    established: '王庭历377年',
    description: '第一个专精于魔法作战的骑士团，以被称为【新星要塞】的巨型太空堡垒为基地。',
    base: '新星要塞',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 3 },
      { label: '领主骑士', count: 4 },
      { label: '游猎骑士队', count: 6, note: '每队6人，总计36人' },
    ],
    total: 44,
  },
  k_domin: {
    id: 'k_domin',
    name: '多米尼牙之盾',
    established: '王庭历403年',
    description: '拉古尔人专属的骑士团，均具备拉古尔人的特殊造物——人工精灵。',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 2 },
      { label: '领主骑士', count: 4 },
      { label: '游猎骑士队', count: 6, note: '每队4人，总计24人' },
    ],
    total: 31,
  },
  k_ice: {
    id: 'k_ice',
    name: '冰雪之傲',
    established: '王庭历490年',
    description: '吉尼斯坦文明因第三次娜迦战争宣誓效忠帝国并助力击退敌军而获封，擅长重锤碾压战术。',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 6 },
      { label: '领主骑士', count: 16 },
    ],
    total: 23,
  },
  k_pioneer: {
    id: 'k_pioneer',
    name: '先驱者',
    established: '王庭历542年',
    description: '因跨越【天蒙裂谷】的壮举获封骑士团，是唯一一个非纯粹军事组织的骑士团。',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 2 },
      { label: '领主骑士', count: 2 },
      { label: '探索骑士队', count: 8, note: '每队6人，总计48人' },
    ],
    total: 53,
  },
  k_blue: {
    id: 'k_blue',
    name: '蓝色鸢尾花',
    established: '王庭历600年',
    description: '常年在边境星区作战，以多样魔法攻击与适应性闻名，因团内多女性成员在帝国广受瞩目。',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 3 },
      { label: '领主骑士', count: 12 },
      { label: '游猎骑士队', count: 4, note: '每队4人，总计16人' },
    ],
    total: 32,
  },
  k_silent: {
    id: 'k_silent',
    name: '寂静猎手',
    established: '王庭历701年',
    description: '前身为奥德里斯星系英雄军团【黑龙军】，因特殊任务功绩被整体改编为骑士团。',
    base: '奥德里斯星系',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 4 },
      { label: '领主骑士', count: 25 },
      { label: '骑士', count: 16 },
    ],
    total: 46,
  },
  k_scream: {
    id: 'k_scream',
    name: '尖啸女妖',
    established: '王庭历922年',
    description: '由大魔导师索琳·索娅创立，擅长法术与空战，在922年被授予骑士团名号。',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 2 },
      { label: '领主骑士', count: 18 },
      { label: '骑士', count: 12 },
    ],
    total: 33,
  },
  k_cloud: {
    id: 'k_cloud',
    name: '云霄',
    established: '王庭历944年',
    description: '建立于东部边境星区，作为贝尔卡王廷在该区域的直接代理力量。',
    base: '东部边境星区',
    org: [
      { label: '团长', count: 1 },
      { label: '副团长', count: 1 },
      { label: '四天将', count: 4 },
      { label: '十二天君', count: 12 },
      { label: '三十六仙将', count: 36 },
    ],
    total: 54,
  },
}

export function getKnight(id: string): KnightData | undefined {
  return KNIGHTS[id]
}
