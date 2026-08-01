/** 势力数据（写死，方便随时修改） */

export interface FactionData {
  id: string
  name: string
  description: string
}

const FACTIONS: Record<string, FactionData> = {
  f_belka: {
    id: 'f_belka',
    name: '贝尔卡王庭',
    description: '贝尔卡帝国的核心统治机构，以贝尔卡行星为原点，统御横跨数十万光年的广袤疆域。王庭之下设有元老院与元帅院两大支柱——元老院执掌内政外交与贵族事务，元帅院统领帝国军团、星界军与游猎部队。万年荣光铸就的庞大官僚与军事体系，至今仍在运转。',
  },
  f_ragul: {
    id: 'f_ragul',
    name: '拉古尔联合',
    description: '由拉古尔人诸部族组成的联合势力，以独特的人工精灵技术闻名于帝国。拉古尔人具备与生俱来的魔力亲和性，其专属骑士团【多米尼牙之盾】的每一名成员均持有人工精灵。作为帝国的重要组成部分，拉古尔联合在军事与魔导技术领域均有着不可替代的地位。',
  },
  f_cloud: {
    id: 'f_cloud',
    name: '云霄天庭',
    description: '建立于帝国东部边境星区的统治机构，作为贝尔卡王廷在该区域的直接代理力量。麾下骑士团【云霄】设有四天将、十二天君、三十六仙将的独特编制，是东部边境星区最强大的军事存在。',
  },
}

export function getFaction(id: string): FactionData | undefined {
  return FACTIONS[id]
}
