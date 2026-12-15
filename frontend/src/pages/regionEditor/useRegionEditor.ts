import { useState, useEffect, useCallback, useRef, useMemo, type ComponentRef } from 'react'
import type { OrbitControls } from '@react-three/drei'
import type { Vector3 } from 'three'
import { districtCount } from '../../data/districts'
import type { World } from '../../types/map'
import type { EditorData } from './editorData'
import type { LayerKey } from './constants'
import { emptyWorld } from './worldDraft'
import { useEditorData } from './useEditorData'

function mapPoint(v: Vector3): [number, number] {
  return [Number(v.x.toFixed(2)), Number(v.z.toFixed(2))]
}

function toggleName(previous: Set<string>, name: string) {
  const next = new Set(previous)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  return next
}

export function useRegionEditor(initial: EditorData) {
  const orbitRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const {
    nations, setNations, regions, setRegions, districts, setDistricts, routes, setRoutes,
    worlds, setWorlds, allVertices, updateRegion, storeWorld, removeWorld, saveError, retrySave,
  } = useEditorData(initial)
  const firstNation = initial.nations[0]?.nation_id ?? ''
  const [showLayers, setShowLayers] = useState<Record<LayerKey, boolean>>({ nation: true, region: true, district: true, route: true, world: true })
  const [toolMode, setToolMode] = useState<LayerKey | null>(null)

  // 国家工具
  const [selectedNationId, setSelectedNationId] = useState<string | null>(null)
  // 星区工具
  const [regionNationId, setRegionNationId] = useState(firstNation)
  const regionList = useMemo(() => regions.filter(r => r.nation_id === regionNationId), [regions, regionNationId])
  const regionColors = useMemo(() => Object.fromEntries(
    regionList.map(r => [r.region_id, r.color || '#f87171'])
  ), [regionList])
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  // 航区工具
  const [distNationId, setDistNationId] = useState(firstNation)
  const distRegionList = useMemo(() => regions.filter(r => r.nation_id === distNationId), [regions, distNationId])
  const [distSelection, setDistRegionId] = useState('')
  const distRegionId = distRegionList.some(r => r.region_id === distSelection) ? distSelection : distRegionList[0]?.region_id ?? ''
  const [selectedDistIdx, setSelectedDistIdx] = useState<number | null>(null)
  const [section, setSection] = useState(false)
  const [collapsedDists, setCollapsedDists] = useState<Set<string>>(new Set())
  // 航道工具
  const [routeNationId, setRouteNationId] = useState(firstNation)
  const routeRegionList = useMemo(() => regions.filter(r => r.nation_id === routeNationId), [regions, routeNationId])
  const [routeSelection, setRouteRegionId] = useState('')
  const routeRegionId = routeRegionList.some(r => r.region_id === routeSelection) ? routeSelection : routeRegionList[0]?.region_id ?? ''
  const [selectedRouteIdx, setSelectedRouteIdx] = useState<number | null>(null)
  const [collapsedRoutes, setCollapsedRoutes] = useState<Set<string>>(new Set())
  // 世界
  const [editingWorld, setEditingWorld] = useState<{ key: string; idx: number } | null>(null)
  const [placeWorldKey, setPlaceWorldKey] = useState<string | null>(null)
  const [editingDistrict, setEditingDistrict] = useState<string | null>(null)
  const [editingWaypoint, setEditingWaypoint] = useState<{ routeName: string; regionId: string; idx: number; pos: [number, number] } | null>(null)

  const toggleLayer = (key: LayerKey) => setShowLayers(p => ({ ...p, [key]: !p[key] }))

  // ── 切换工具时清空所有选中与放置状态 ──
  const switchTool = (key: LayerKey | null) => {
    setToolMode(key)
    setSection(false)
    setSelectedNationId(null)
    setSelectedRegionId(null)
    setSelectedDistIdx(null)
    setSelectedRouteIdx(null)
    setPlaceWorldKey(null)
  }

  const availableDistricts = districts[distRegionId]
  const readout = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setSection(false)
    setPlaceWorldKey(null)
  }, [distRegionId])
  useEffect(() => {
    if (availableDistricts) setCollapsedDists(new Set(availableDistricts.map(s => s.name)))
  }, [distRegionId, availableDistricts?.length])
  useEffect(() => { if (routeRegionId) setCollapsedRoutes(new Set((routes[routeRegionId] || []).map(s => s.name))) }, [routeRegionId])

  // ── 国家绘制 ──
  const selectedNation = nations.find(n => n.nation_id === selectedNationId) || null
  const nationColor = selectedNation?.color || '#818cf8'
  const drawingVertices = (toolMode === 'nation' && selectedNation) ? selectedNation.vertices : undefined
  const isNatDrawing = toolMode === 'nation' && !!selectedNationId

  const handleNatPoint = useCallback((v: Vector3) => {
    if (!isNatDrawing || !selectedNationId) return
    const point = mapPoint(v)
    setNations(prev => prev.map(n => n.nation_id === selectedNationId ? { ...n, vertices: [...n.vertices, point] } : n))
  }, [isNatDrawing, selectedNationId])

  const handleNewNation = () => {
    const name = prompt('国家名称：')?.trim(); if (!name) return
    const id = name.toLowerCase().replace(/\s+/g, '_')
    if (nations.find(n => n.nation_id === id)) { alert('已存在'); return }
    setNations(prev => [...prev, { nation_id: id, name, color: '#818cf8', vertices: [] }])
    setSelectedNationId(id)
  }
  const handleUndoNat = () => {
    if (!selectedNationId) return
    setNations(prev => prev.map(n => n.nation_id === selectedNationId ? { ...n, vertices: n.vertices.slice(0, -1) } : n))
  }
  const handleDeleteNat = () => {
    if (!selectedNationId) return
    setNations(prev => prev.filter(n => n.nation_id !== selectedNationId))
    setSelectedNationId(null)
  }

  // ── 星区绘制 ──
  const isRegionDrawing = toolMode === 'region' && !!selectedRegionId
  const regionVertices = (toolMode === 'region' && selectedRegionId) ? (allVertices[selectedRegionId] || []) : undefined

  const handleRegionPoint = useCallback((v: Vector3) => {
    if (!isRegionDrawing || !selectedRegionId) return
    const point = mapPoint(v)
    setRegions(prev => prev.map(r => r.region_id === selectedRegionId
      ? { ...r, vertices: [...r.vertices, point] } : r))
  }, [isRegionDrawing, selectedRegionId, setRegions])

  const handleNewRegion = () => {
    const name = prompt('星区名称：')?.trim(); if (!name) return
    const id = name.toLowerCase().replace(/\s+/g, '_')
    if (allVertices[id]) { alert('已存在'); return }
    setRegions(prev => [...prev, { region_id: id, name, vertices: [], nation_id: regionNationId, color: '#f87171' }])
    setSelectedRegionId(id)
  }
  const handleUndoRegion = () => {
    if (!selectedRegionId) return
    setRegions(prev => prev.map(r => r.region_id === selectedRegionId
      ? { ...r, vertices: r.vertices.slice(0, -1) } : r))
  }
  const handleDeleteRegion = () => {
    if (!selectedRegionId) return
    setRegions(prev => prev.filter(r => r.region_id !== selectedRegionId))
    setSelectedRegionId(null)
  }

  // ── 航区绘制 ──
  const spatial = toolMode === 'district' && districtCount(distRegionId) > 0
  const isDistDrawing = toolMode === 'district' && !spatial && selectedDistIdx !== null
  const distList = availableDistricts ?? []

  const handleDistPoint = useCallback((v: Vector3) => {
    if (!isDistDrawing || selectedDistIdx === null || !distRegionId) return
    const point = mapPoint(v)
    setDistricts(prev => {
      const list = [...(prev[distRegionId] || [])]
      if (selectedDistIdx < list.length) list[selectedDistIdx] = { ...list[selectedDistIdx], drawn: true, vertices: [...list[selectedDistIdx].vertices, point] }
      return { ...prev, [distRegionId]: list }
    })
  }, [isDistDrawing, selectedDistIdx, distRegionId])

  // ── 航道绘制 ──
  const isRouteDrawing = toolMode === 'route' && selectedRouteIdx !== null
  const routeList = routes[routeRegionId] || []

  const handleRoutePoint = useCallback((v: Vector3) => {
    if (!isRouteDrawing || selectedRouteIdx === null || !routeRegionId) return
    const point = mapPoint(v)
    setRoutes(prev => {
      const list = [...(prev[routeRegionId] || [])]
      if (selectedRouteIdx < list.length) list[selectedRouteIdx] = { ...list[selectedRouteIdx], drawn: true, vertices: [...list[selectedRouteIdx].vertices, point] }
      return { ...prev, [routeRegionId]: list }
    })
  }, [isRouteDrawing, selectedRouteIdx, routeRegionId])

  const toggleDistCard = (name: string) => setCollapsedDists(prev => toggleName(prev, name))
  const toggleRouteCard = (name: string) => setCollapsedRoutes(prev => toggleName(prev, name))

  const handleCreateWorld = (districtName: string) => {
    if (!distRegionId) return
    const wk = `${distRegionId}/${districtName}`
    const w = emptyWorld()
    setWorlds(prev => ({ ...prev, [wk]: [...(prev[wk] || []), w] }))
    // 进入放置模式
    setPlaceWorldKey(wk)
    // 镜头拉近到航区
    const dist = distList.find(s => s.name === districtName)
    if (spatial && dist) setSelectedDistIdx(distList.indexOf(dist))
    if (dist && dist.vertices.length >= 3) {
      const cx = dist.vertices.reduce((s: number, v: [number, number]) => s + v[0], 0) / dist.vertices.length
      const cz = dist.vertices.reduce((s: number, v: [number, number]) => s + v[1], 0) / dist.vertices.length
      const r = Math.max(...dist.vertices.map((v: [number, number]) => Math.abs(v[0] - cx)), ...dist.vertices.map((v: [number, number]) => Math.abs(v[1] - cz))) * 2.5
      const orb = orbitRef.current
      if (orb) { orb.target.set(cx, 0, cz); orb.object.position.set(cx, Math.max(3, r * 0.6), cz + 0.5); orb.update() }
    }
  }

  // 世界放置点击
  const handleWorldPlace = useCallback((v: Vector3) => {
    if (!placeWorldKey) return
    const point = mapPoint(v)
    const key = placeWorldKey
    const placedIdx = (worlds[key] || []).findIndex(w => w.position == null)
    setWorlds(prev => {
      const list = [...(prev[key] || [])]
      const i = list.findIndex(w => w.position == null)
      if (i >= 0) list[i] = { ...list[i], position: point }
      return { ...prev, [key]: list }
    })
    setPlaceWorldKey(null)
    setEditingWorld({ key, idx: placedIdx >= 0 ? placedIdx : 0 })
  }, [placeWorldKey, worlds])

  const handleEditWorld = (districtName: string, worldName: string) => {
    if (!distRegionId) return
    const wk = `${distRegionId}/${districtName}`
    const list = worlds[wk] || []
    const idx = list.findIndex(w => w.name === worldName)
    if (idx >= 0) setEditingWorld({ key: wk, idx })
  }

  const handleSaveWorld = async (updated: World) => {
    if (!editingWorld) return
    try {
      await storeWorld(editingWorld.key, editingWorld.idx, updated)
      setEditingWorld(null)
    } catch (error) {
      alert('保存失败：' + (error as Error).message)
    }
  }
  const handleNewDistrict = () => {
    const name = prompt('航区名称：')?.trim(); if (!name || !distRegionId) return
    if (distList.some(d => d.name === name)) { alert('已存在'); return }
    setDistricts(prev => ({ ...prev, [distRegionId]: [...(prev[distRegionId] || []), { name, drawn: false, vertices: [] }] }))
    setCollapsedDists(prev => new Set([...prev, name]))
  }
  const handleNewRoute = () => {
    const name = prompt('航道名称：')?.trim(); if (!name || !routeRegionId) return
    if (routeList.some(r => r.name === name)) { alert('已存在'); return }
    setRoutes(prev => ({ ...prev, [routeRegionId]: [...(prev[routeRegionId] || []), { name, drawn: false, vertices: [] }] }))
    setCollapsedRoutes(prev => new Set([...prev, name]))
  }
  const handleUndoDist = () => {
    if (selectedDistIdx === null || !distRegionId) return
    setDistricts(prev => { const l = [...(prev[distRegionId] || [])]; if (l[selectedDistIdx]) l[selectedDistIdx] = { ...l[selectedDistIdx], vertices: l[selectedDistIdx].vertices.slice(0, -1) }; return { ...prev, [distRegionId]: l } })
  }
  const handleUndoRoute = () => {
    if (selectedRouteIdx === null || !routeRegionId) return
    setRoutes(prev => { const l = [...(prev[routeRegionId] || [])]; if (l[selectedRouteIdx]) l[selectedRouteIdx] = { ...l[selectedRouteIdx], vertices: l[selectedRouteIdx].vertices.slice(0, -1) }; return { ...prev, [routeRegionId]: l } })
  }
  const handleDeleteDist = () => {
    if (selectedDistIdx === null || !distRegionId) return
    setDistricts(prev => ({ ...prev, [distRegionId]: (prev[distRegionId] || []).filter((_, i) => i !== selectedDistIdx) }))
    setSelectedDistIdx(null)
  }
  const handleDeleteRoute = () => {
    if (selectedRouteIdx === null || !routeRegionId) return
    setRoutes(prev => ({ ...prev, [routeRegionId]: (prev[routeRegionId] || []).filter((_, i) => i !== selectedRouteIdx) }))
    setSelectedRouteIdx(null)
  }

  const handleDeleteWorld = (districtName: string, worldName: string) => {
    if (!distRegionId) return
    removeWorld(distRegionId, districtName, worldName).catch(error => alert('删除失败：' + error.message))
  }

  // 3D 场景展示哪个星区的航区/航道：优先跟随当前工具选中的星区
  const activeRegionId =
    (toolMode === 'route' ? routeRegionId || distRegionId : distRegionId || routeRegionId) || 'wangting'

  const region = regionList.find(r => r.region_id === selectedRegionId)
  const district = selectedDistIdx === null ? undefined : distList[selectedDistIdx]
  const route = selectedRouteIdx === null ? undefined : routeList[selectedRouteIdx]
  const selection = toolMode === 'nation' ? selectedNation : toolMode === 'region' ? region
    : toolMode === 'district' ? district : toolMode === 'route' ? route : null

  function selectCell(index: number) {
    const i = distList.findIndex(d => d.cell_index === index)
    if (i >= 0) setSelectedDistIdx(selectedDistIdx === i ? null : i)
  }

  return {
    scene: {
      orbitRef, readout, regionId: activeRegionId, allVertices, districts, routes, worlds, nations, showLayers,
      drawingVertices, drawingColor: nationColor, regionVertices, regionColor: region?.color || '#f87171',
      highlightedRegionId: selectedRegionId, regionColors,
      distVertices: isDistDrawing ? district?.vertices : undefined,
      routeVertices: isRouteDrawing ? route?.vertices : undefined,
      section: spatial && section, selectedCell: spatial ? district?.cell_index : undefined,
      onCellSelect: spatial ? selectCell : undefined,
      onPoint: placeWorldKey ? handleWorldPlace : isNatDrawing ? handleNatPoint : isRegionDrawing ? handleRegionPoint
        : isDistDrawing ? handleDistPoint : isRouteDrawing ? handleRoutePoint : undefined,
    },
    toolMode, switchTool, toggleLayer, selection, spatial, saveError, retrySave,
    nationPanel: {
      nations, selectedNationId, nationColor, setSelectedNationId, setNations,
      handleNewNation, handleUndoNat, handleDeleteNat,
    },
    regionPanel: {
      nations, regionNationId, regionList, selectedRegionId, setRegionNationId, setSelectedRegionId,
      updateRegion, handleNewRegion, handleUndoRegion, handleDeleteRegion,
    },
    districtFilter: { nations, distNationId, distRegionList, distRegionId, setDistNationId, setDistRegionId, setSelectedDistIdx },
    routeFilter: { nations, routeNationId, routeRegionList, routeRegionId, setRouteNationId, setRouteRegionId, setSelectedRouteIdx },
    districtPanel: {
      distRegionId, distList, worlds, collapsedDists, selectedDistIdx, setSelectedDistIdx,
      spatial, section, setSection, toggleDistCard, handleCreateWorld, handleDeleteWorld, handleEditWorld,
      handleNewDistrict, handleUndoDist, handleDeleteDist, onEditDistrict: setEditingDistrict,
    },
    routePanel: {
      routeList, selectedRouteIdx, setSelectedRouteIdx, collapsedRoutes, toggleRouteCard,
      handleNewRoute, handleUndoRoute, handleDeleteRoute,
      onEditWaypoint: (routeName: string, idx: number, pos: [number, number]) =>
        setEditingWaypoint({ routeName, regionId: routeRegionId, idx, pos }),
    },
    world: editingWorld && worlds[editingWorld.key]?.[editingWorld.idx],
    handleSaveWorld, closeWorld: () => setEditingWorld(null),
    districtInfo: editingDistrict && {
      districtName: editingDistrict, regionId: distRegionId,
      importantWorlds: worlds[`${distRegionId}/${editingDistrict}`] ?? [],
      onClose: () => setEditingDistrict(null),
    },
    waypoint: editingWaypoint && { ...editingWaypoint, onClose: () => setEditingWaypoint(null) },
  }
}

export type RegionEditor = ReturnType<typeof useRegionEditor>
