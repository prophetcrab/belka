import { useMemo, useRef, useState } from 'react'
import { districtCount } from '../../data/districts'
import type { DistrictInfo } from '../../types/map'
import { DRAW_TOOLS, SUBREGION_COLORS, type LayerKey, type Tool } from './constants'
import type { EditorData } from './editorData'
import type { Borders, Point } from './geometry'
import { useEditorData } from './useEditorData'
import { useVertexEditor } from './useVertexEditor'

type Item = { id: string; name: string; vertices: Point[]; color: string; cell?: number | null }

export function useRegionEditor(initial: EditorData) {
  const data = useEditorData(initial)
  const { nations, regions, districts, routes, worlds, setNations, setRegions, setDistricts, setRoutes } = data
  const [tool, setTool] = useState<Tool>('region')
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    nation: true, region: true, district: false, route: true, world: true,
  })
  const [nation, setNation] = useState('')
  const [region, setRegion] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [section, setSection] = useState(false)
  const [editingDistrict, setEditingDistrict] = useState<string | null>(null)
  const [inside, setInside] = useState(false)
  const readout = useRef<HTMLDivElement>(null)

  const nationId = nations.find(n => n.nation_id === nation)?.nation_id ?? nations[0]?.nation_id ?? ''
  const regionList = useMemo(() => regions.filter(r => r.nation_id === nationId), [regions, nationId])
  const parent = regionList.find(r => r.region_id === region) ?? regionList[0]
  const regionId = parent?.region_id ?? ''
  const nested = tool === 'district' || tool === 'route'
  const spatial = tool === 'district' && districtCount(regionId) > 0
  const label = DRAW_TOOLS.find(t => t.key === tool)!.label
  const items = useMemo<Item[]>(() => {
    if (tool === 'nation') return nations.map(n => ({ ...n, id: n.nation_id }))
    if (tool === 'region') return regionList.map(r => ({ ...r, id: r.region_id }))
    const list = tool === 'district' ? districts[regionId] : routes[regionId]
    return (list ?? []).map(row => ({
      ...row, id: row.name, cell: row.cell_index, color: SUBREGION_COLORS[tool].edge,
    }))
  }, [tool, nations, regionList, districts, routes, regionId])
  const selection = items.find(item => item.id === active)
  const editing = !!selection && !spatial

  const borders: Borders = useMemo(() => tool !== 'region' || !active ? {} : Object.fromEntries(
    regionList.filter(r => r.region_id !== active).map(r => [r.region_id, r.vertices])
  ), [tool, active, regionList])

  function changeVertices(vertices: Point[], shared: Borders) {
    if (!editing) return
    if (tool === 'nation') {
      setNations(prev => prev.map(n => n.nation_id === active ? { ...n, vertices } : n))
    } else if (tool === 'region') {
      setRegions(prev => prev.map(r => {
        const path = r.region_id === active ? vertices : shared[r.region_id]
        return Array.isArray(path) && path !== r.vertices ? { ...r, vertices: path } : r
      }))
    } else {
      const update = tool === 'district' ? setDistricts : setRoutes
      update(prev => ({
        ...prev, [regionId]: prev[regionId].map(row => row.name === active
          ? { ...row, vertices, drawn: !!vertices.length } : row),
      }))
    }
  }

  const points = useVertexEditor(selection?.vertices ?? [], borders, changeVertices)

  function select(id: string | null, index?: number) {
    const item = items.find(row => row.id === id)
    if (id !== active) points.reset(!!id && !item?.vertices.length)
    if (index !== undefined) points.select(index)
    setActive(id)
    if (id) {
      setLayers(prev => prev[tool] ? prev : { ...prev, [tool]: true })
      if (tool === 'nation') setNation(id)
      if (tool === 'region') setRegion(id)
    }
  }

  function clearContext() {
    select(null)
    setQuery('')
    setSection(false)
  }

  function switchTool(next: Tool) {
    clearContext()
    setTool(next)
    setLayers(prev => ({ ...prev, [next]: true }))
  }

  function toggleLayer(key: LayerKey) {
    if (key === tool && layers[key]) select(null)
    setLayers(prev => ({ ...prev, [key]: !prev[key] }))
  }

  function changeColor(id: string, color: string) {
    if (tool === 'region') data.updateRegion(id, { color })
    if (tool === 'nation') setNations(prev => prev.map(n => n.nation_id === id ? { ...n, color } : n))
  }

  function saveName(name: string, renameId?: string) {
    if (!name || name.includes('/')) return '请输入名称，名称中不能包含 /'
    const id = nested ? name : name.toLowerCase().replace(/\s+/g, '_')
    const duplicate = items.some(row => row.id !== renameId && (row.name === name || row.id === id))
    if (duplicate || (tool === 'region' && !renameId && regions.some(r => r.region_id === id))) {
      return label + '名称已存在'
    }
    if (renameId) {
      // 只改显示名，保留星区、航区和世界的引用。
      data.updateRegion(renameId, { name })
    } else {
      if (tool === 'nation') {
        setNations(prev => [...prev, { nation_id: id, name, color: '#818cf8', vertices: [] }])
      } else if (tool === 'region') {
        setRegions(prev => [...prev, { region_id: id, name, nation_id: nationId, color: '#f87171', vertices: [] }])
      } else if (!spatial) {
        const update = tool === 'district' ? setDistricts : setRoutes
        update(prev => ({
          ...prev, [regionId]: [...(prev[regionId] ?? []), { name, drawn: false, vertices: [] }],
        }))
      }
      select(id)
    }
    setQuery('')
  }

  function deleteSelection() {
    if (!selection || spatial) return
    if (tool === 'nation' && regions.some(r => r.nation_id === selection.id)) {
      throw new Error('该国家仍有下属星区，删除后将无法从国家列表访问这些星区。请先处理下属星区。')
    }
    if (tool === 'district' && worlds[regionId + '/' + selection.name]?.length) {
      throw new Error('该航区内仍有世界，请先在航区内处理这些世界。')
    }
    if (tool === 'nation') setNations(prev => prev.filter(n => n.nation_id !== active))
    else if (tool === 'region') data.removeRegion(selection.id)
    else {
      const update = tool === 'district' ? setDistricts : setRoutes
      update(prev => ({ ...prev, [regionId]: prev[regionId].filter(row => row.name !== active) }))
    }
    select(null)
  }

  const sharedPoints = useMemo(() => {
    const keys = new Set(Object.values(borders).flat().map(p => p.join(',')))
    return points.vertices.map(p => keys.has(p.join(',')))
  }, [borders, points.vertices])
  const inspect = spatial && layers.district
  return {
    data, tool, label, layers, toggleLayer, switchTool, nested, spatial, inspect, section,
    toggleSection: () => { setSection(!section); select(null) },
    nationId, regionId, regionList, parent, items, query, setQuery, selection, select, editing, points, sharedPoints,
    chooseNation: (id: string) => { clearContext(); setNation(id); setRegion('') },
    chooseRegion: (id: string) => { clearContext(); setRegion(id) },
    changeColor, saveName, deleteSelection, readout,
    selectCell: (cell: number) => {
      const item = items.find(row => row.cell === cell)
      if (item) { setQuery(''); select(active === item.id ? null : item.id) }
    },
    inside, setInside,
    editDistrict: setEditingDistrict,
    districtInfo: editingDistrict && {
      districtName: editingDistrict, regionId,
      importantWorlds: worlds[regionId + '/' + editingDistrict] ?? [],
      onSave: async (name: string, info: Partial<DistrictInfo>) => {
        await data.storeDistrict(regionId, editingDistrict, name, info)
        if (name !== editingDistrict) {
          if (active === editingDistrict) setActive(name)
          setQuery('')
        }
        setEditingDistrict(null)
      },
      onClose: () => setEditingDistrict(null),
    },
  }
}

export type RegionEditor = ReturnType<typeof useRegionEditor>
