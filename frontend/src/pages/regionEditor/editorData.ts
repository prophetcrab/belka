import * as api from '../../api/map.ts'
import { districtCount } from '../../data/districts.ts'
import type { Nation, RegionRecord, SubRegion, World, WorldRecord } from '../../types/map'

type Shapes = Record<string, SubRegion[]>
export type EditorData = {
  nations: Nation[]
  regions: RegionRecord[]
  districts: Shapes
  routes: Shapes
  worlds: Record<string, World[]>
}

function shapes(groups: Shapes): Shapes {
  return Object.fromEntries(Object.entries(groups).map(([id, list]) => [
    id, list.map(({ name, drawn, vertices, cell_index }) => ({
      name, drawn: !!drawn, vertices: vertices ?? [], cell_index,
    })),
  ]))
}

export function groupWorlds(records: WorldRecord[]) {
  const worlds: EditorData['worlds'] = {}
  for (const w of records) {
    const key = `${w.region_id}/${w.owner_name || w.district_name}`
    const group = worlds[key] ??= []
    group.push({
      name: w.name, position: w.position ?? null, stars: w.stars ?? [], planets: w.planets ?? [],
      belts: w.belts ?? [], affiliation: w.affiliation || '', description: w.description || '',
    })
  }
  return worlds
}

export function worldRecord(key: string, world: World): WorldRecord {
  const [region_id, ...owner] = key.split('/')
  return { ...world, region_id, owner_name: owner.join('/') }
}

export async function loadEditor(signal: AbortSignal): Promise<EditorData> {
  const [nations, regions, districts, routes, worlds] = await Promise.all([
    api.listNations(signal), api.listRegions(signal), api.listDistricts(signal),
    api.listRoutes(signal), api.listWorlds(signal),
  ])
  return { nations, regions, districts: shapes(districts), routes: shapes(routes), worlds: groupWorlds(worlds) }
}

export type Drawing = Omit<EditorData, 'worlds'>

export function renameDistrict(data: Pick<EditorData, 'districts' | 'worlds'>, region: string, from: string, to: string) {
  const districts = {
    ...data.districts,
    [region]: data.districts[region].map(d => d.name === from ? { ...d, name: to } : d),
  }
  const key = region + '/' + from
  if (!data.worlds[key]) return { districts, worlds: data.worlds }
  const { [key]: owned, ...rest } = data.worlds
  return { districts, worlds: { ...rest, [region + '/' + to]: owned } }
}

// React 编辑操作以不可变方式替换单条记录。加载、切换选中项和展开面板均不触发写入。
export async function saveChanges(before: Drawing, after: Drawing) {
  if (before.nations !== after.nations) {
    const previous = new Map(before.nations.map(n => [n.nation_id, n]))
    for (const nation of after.nations) {
      if (previous.get(nation.nation_id) !== nation) await api.saveNation(nation)
      previous.delete(nation.nation_id)
    }
    for (const id of previous.keys()) await api.deleteNation(id)
  }
  if (before.regions !== after.regions) {
    const previous = new Map(before.regions.map(r => [r.region_id, r]))
    for (const { region_id: id, name, nation_id, vertices, color } of after.regions) {
      const old = previous.get(id)
      previous.delete(id)
      const patch = {
        name: old?.name !== name ? name : undefined,
        nation_id: old?.nation_id !== nation_id ? nation_id : undefined,
        vertices: old?.vertices !== vertices ? vertices : undefined,
        color: old?.color !== color ? color : undefined,
      }
      if (Object.values(patch).some(v => v !== undefined)) await api.saveRegion(id, patch)
    }
    for (const id of previous.keys()) await api.deleteRegion(id)
  }
  for (const kind of ['districts', 'routes'] as const) {
    if (before[kind] === after[kind]) continue
    for (const [id, list] of Object.entries(after[kind])) {
      if (list === before[kind][id] || (kind === 'districts' && districtCount(id))) continue
      const previous = new Map(before[kind][id]?.map(row => [row.name, row]))
      for (const row of list) {
        if (previous.get(row.name) !== row) await api.saveShape(id, kind, row)
        previous.delete(row.name)
      }
      for (const name of previous.keys()) await api.deleteShape(id, kind, name)
    }
  }
}
