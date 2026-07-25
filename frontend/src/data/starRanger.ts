/** 星辰游侠小队成员数据（写死，方便随时修改） */

export interface StarRangerMember {
  id: string
  name: string
  role?: string    // 队内职务，如"队长"
  avatar: string   // public 目录下的路径
}

const MEMBERS: StarRangerMember[] = [
  {
    id: 'erika',
    name: '艾莉卡·凯恩·维拉莉丝',
    role: '队长',
    avatar: '/Character/StarRanger/erika_head.png',
  },
]

/** 获取星辰游侠全部成员 */
export function getStarRangerMembers(): StarRangerMember[] {
  return MEMBERS
}

/** 按 id 获取 */
export function getStarRangerMember(id: string): StarRangerMember | undefined {
  return MEMBERS.find((m) => m.id === id)
}
