/** 角色数据索引入口 —— 新增角色在此注册 */
import type { CharacterDetail } from './types'
import erika from './erika'

const ALL: Record<string, CharacterDetail> = {
  erika,
}

export function getCharacterDetail(id: string): CharacterDetail | undefined {
  return ALL[id]
}

export type { CharacterDetail } from './types'
