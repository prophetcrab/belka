/** 星辰游侠小队成员数据（写死，方便随时修改） */

export interface StarRangerMember {
  id: string
  name: string
  role?: string    // 队内职务，如"队长"
  avatar?: string  // public 目录下的路径，暂缺时显示占位
}

const MEMBERS: (StarRangerMember | undefined)[] = [
  {
    id: 'erika',
    name: '艾莉卡·凯恩·维拉莉丝',
    role: '队长',
    avatar: '/Character/StarRanger/erika_head.png',
  },
  {
    id: 'talyana',
    name: '塔莉雅娜·维斯塔梅拉',
  },
  {
    id: 'karol',
    name: '卡萝尔·格蕾·格罗勒斯',
    avatar: '/Character/StarRanger/Karol_head.png',
  },
  {
    id: 'eliza',
    name: '伊莉莎·弗洛斯卡',
    avatar: '/Character/StarRanger/Eliza_Head.png',
  },
  {
    id: 'haila',
    name: '海拉·米歇尔·迪米柯兰特',
  },
  {
    id: 'jiali',
    name: '嘉莉·迪耶海姆',
  },
  {
    id: 'luokar',
    name: '洛卡尔·布雷特',
  },
  {
    id: 'ansel',
    name: '安塞尔·布雷特',
  },
]

/** 获取星辰游侠全部成员 */
export function getStarRangerMembers(): (StarRangerMember | undefined)[] {
  return MEMBERS
}

/** 按 id 获取 */
export function getStarRangerMember(id: string): StarRangerMember | undefined {
  return MEMBERS.find((m) => m?.id === id)
}
