/** 综览数据（写死，方便随时修改） */

export interface OverviewItem {
  id: number
  title: string
  content: string | null
}

const OVERVIEWS: OverviewItem[] = [
  {
    id: 1,
    title: '综览',
    content: `帝国的辉煌尚未落幕，蛰伏于黑暗深处的敌人，已悄然磨亮了獠牙。
横跨数十万光年的疆域，亿万文明的俯首称臣——这个古老文明所沐浴的，是星光铸就的万年荣光。
然而，当前所未有的强敌自虚空中浮现，当昔日的猎手再度从蛮荒中归来，当银河的战火一路烧向帝国的心脏——
战舰倾覆如陨星坠落，军团崩碎似长堤溃决。
那些曾经睥睨银河的骑士们，如今亦被卷入大战的血与火之中，再无暇仰望星空。
万年荣光之下，终究没有不散的宴席。
古老的帝国，与她或新或旧的宿敌，再一次站在了命运交汇的十字路口。
而这一次，星光之下，再无人能全身而退。`,
  },
  {
    id: 2,
    title: '贝尔卡帝国',
    content: `自贝尔卡行星的大地启程，踏上通往银河无尽星空的征途。
贝尔卡帝国——这片星海中唯一的霸主，已屹立于群星之间长达一万八千余年。
数以十万计的文明俯首称臣，亿兆生灵皆在帝国的荣光下生活。
在那黄金纪元里，帝国的意志如同烈日般照亮整个银河。
然而，当黄金岁月的光辉逐渐褪去，辽阔的疆域即将分崩离析。昔日同袍化作仇敌，帝国的子民彼此厮杀。
【第七次娜迦战争】与【泰坦战役】，不过是这动荡时代的开端。`,
  },
]

/** 获取所有综览条目 */
export function getOverviews(): OverviewItem[] {
  return OVERVIEWS
}

/** 按 ID 获取单条综览 */
export function getOverviewById(id: number): OverviewItem | undefined {
  return OVERVIEWS.find((o) => o.id === id)
}
