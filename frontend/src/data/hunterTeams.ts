/** 游猎骑士队成员数据 —— 按队伍名组织，每队最多 8 人 */
import type { StarRangerMember } from './starRanger'
import { getStarRangerMembers } from './starRanger'

export { type StarRangerMember } from './starRanger'

const TEAMS: Record<string, (StarRangerMember | undefined)[]> = {
  '帝国意志': [
    {
      id: 'leva',
      name: '莱瓦·夫洛纳',
      role: '队长',
    },
    {
      id: 'luger',
      name: '鲁格尔·提姆·埃莱萨',
      role: '副队长',
    },
    undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '天穹之鹰': [
    {
      id: 'milisha',
      name: '米莉莎·弗洛依索卡尔',
      role: '队长',
      avatar: '/Character/FirmamentEagle/melissa_head.png',
    },
    undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '永恒之盾': [
    undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '天威猎刃': [
    undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '耀阳之剑': [
    undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '星辰游侠': getStarRangerMembers(),
  '深渊回声': [
    undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
  '微光侍者': [
    {
      id: 'monica',
      name: '莫妮卡·提姆札特·安菲蕾尔',
      role: '队长',
      avatar: '/Character/ImmortalWarrior/monica_head.png',
    },
    undefined, undefined, undefined,
    undefined, undefined, undefined, undefined,
  ],
}

/** 骑士团本部 —— 按 骑士团ID/部门 组织，每项最多 4 人 */
const HEADQUARTERS: Record<string, (StarRangerMember | undefined)[]> = {
  'k_yang/骑士团本部': [
    {
      id: 'aker',
      name: '阿克尔·冯·赫尔塞里昂',
      role: '团长',
    },
    {
      id: 'wuyuelin',
      name: '五月凛',
      role: '副团长',
    },
    {
      id: 'elsia',
      name: '艾尔希娅',
      role: '副团长',
      avatar: '/Character/BlazingSun/aelsia_head.png',
    },
    undefined,
  ],
  'k_rong/骑士团本部': [
    {
      id: 'victoria',
      name: '维多利亚·凯西斯',
      role: '团长',
    },
    {
      id: 'eclaire',
      name: '艾克莱尔·安维拉',
      role: '副团长',
      avatar: '/Character/GloryLaurel/eclair_head.png',
    },
    {
      id: 'anna',
      name: '安娜·瑟勒斯',
      role: '副团长',
      avatar: '/Character/GloryLaurel/anna_head.png',
    },
    {
      id: 'gulei',
      name: '格蕾·因杜伽·阿塔利娅',
      role: '副团长',
      avatar: '/Character/GloryLaurel/grey_head.png',
    },
  ],
}

/** 根据队伍名获取成员列表（游猎骑士队 8 人） */
export function getTeamMembers(team: string): (StarRangerMember | undefined)[] {
  return TEAMS[team] ?? Array(8).fill(undefined)
}

/** 根据骑士团ID和部门名获取成员列表（4 人） */
export function getHeadquarterMembers(knightId: string, dept: string): (StarRangerMember | undefined)[] {
  return HEADQUARTERS[`${knightId}/${dept}`] ?? Array(4).fill(undefined)
}
