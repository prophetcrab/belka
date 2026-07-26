/** 角色数据索引入口 —— 新增角色在此注册 */
import type { CharacterDetail } from './types'
import erika from './erika'
import karol from './karol'
import eliza from './eliza'
import talyana from './talyana'
import haila from './haila'
import jiali from './jiali'
import luokar from './luokar'
import ansel from './ansel'
import milisha from './milisha'
import leva from './leva'
import luger from './luger'
import aker from './aker'
import wuyuelin from './wuyuelin'
import victoria from './victoria'
import eclaire from './eclaire'
import anna from './anna'
import gulei from './gulei'
import monica from './monica'

const ALL: Record<string, CharacterDetail> = {
  erika,
  karol,
  eliza,
  talyana,
  haila,
  jiali,
  luokar,
  ansel,
  milisha,
  leva,
  luger,
  aker,
  wuyuelin,
  victoria,
  eclaire,
  anna,
  gulei,
  monica,
}

export function getCharacterDetail(id: string): CharacterDetail | undefined {
  return ALL[id]
}

export type { CharacterDetail } from './types'
