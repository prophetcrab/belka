import { useState, useEffect, Suspense, useCallback, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import EditorScene, { getOrbitRef } from './EditorScene'
import { REGION_NAMES } from './types'
import type { Nation, SubRegion, World } from './types'
import WorldEditorPopup from './WorldEditorPopup'
import { B, DEFAULT_DISTRICTS, DRAW_TOOLS, LAYERS, glow, type LayerKey } from './constants'
import { HelpBox, VertBox } from './panels/shared'
import NationPopup from './panels/NationPopup'
import RegionPopup from './panels/RegionPopup'
import DistrictLeftPopup from './panels/DistrictLeftPopup'
import DistrictRightPanel from './panels/DistrictRightPanel'
import DistrictEditPopup from './panels/DistrictEditPopup'
import WaypointEditPopup from './panels/WaypointEditPopup'
import RouteLeftPopup from './panels/RouteLeftPopup'
import RouteRightPanel from './panels/RouteRightPanel'

export default function RegionEditorPage() {
  const [allVertices, setAllVertices] = useState<Record<string, [number, number][]>>({})
  const [districts, setDistricts] = useState<Record<string, SubRegion[]>>({})
  const [routes, setRoutes] = useState<Record<string, SubRegion[]>>({})
  const [worlds, setWorlds] = useState<Record<string, World[]>>({})
  const [nations, setNations] = useState<Nation[]>([])
  const [showLayers, setShowLayers] = useState<Record<LayerKey, boolean>>({ nation: true, region: true, district: true, route: true, world: true })
  const [toolMode, setToolMode] = useState<string | null>(null)

  // 国家工具
  const [selectedNationId, setSelectedNationId] = useState<string | null>(null)
  // 星区工具
  const [regionNationId, setRegionNationId] = useState<string>('')
  const [regionList, setRegionList] = useState<any[]>([])
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  // 航区工具
  const [distNationId, setDistNationId] = useState<string>('')
  const [distRegionList, setDistRegionList] = useState<any[]>([])
  const [distRegionId, setDistRegionId] = useState<string>('')
  const [selectedDistIdx, setSelectedDistIdx] = useState<number | null>(null)
  const [collapsedDists, setCollapsedDists] = useState<Set<string>>(new Set())
  // 航道工具
  const [routeNationId, setRouteNationId] = useState<string>('')
  const [routeRegionList, setRouteRegionList] = useState<any[]>([])
  const [routeRegionId, setRouteRegionId] = useState<string>('')
  const [selectedRouteIdx, setSelectedRouteIdx] = useState<number | null>(null)
  const [collapsedRoutes, setCollapsedRoutes] = useState<Set<string>>(new Set())
  // 世界
  const [editingWorld, setEditingWorld] = useState<{ key: string; idx: number } | null>(null)
  const [placeWorldKey, setPlaceWorldKey] = useState<string | null>(null)
  const [editingDistrict, setEditingDistrict] = useState<string | null>(null)
  const [editingWaypoint, setEditingWaypoint] = useState<{ routeName: string; regionId: string; idx: number; pos: [number, number] } | null>(null)

  const toggleLayer = (key: LayerKey) => setShowLayers(p => ({ ...p, [key]: !p[key] }))

  // ── 切换工具时清空所有选中与放置状态 ──
  const switchTool = (key: string | null) => {
    setToolMode(key)
    setSelectedNationId(null)
    setSelectedRegionId(null)
    setSelectedDistIdx(null)
    setSelectedRouteIdx(null)
    setPlaceWorldKey(null)
  }

  // ── 自动保存 ──
  const regionsReady = useRef(false)
  const districtsReady = useRef(false)
  const routesReady = useRef(false)
  useEffect(() => { const t = setTimeout(() => { if (regionsReady.current) { for (const [id, pts] of Object.entries(allVertices)) { fetch(`/api/regions/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vertices: pts }) }).catch(() => {}) } } else { regionsReady.current = true } }, 600); return () => clearTimeout(t) }, [allVertices])
  useEffect(() => { const t = setTimeout(() => { if (districtsReady.current) { for (const [rid, list] of Object.entries(districts)) { for (const s of list) { fetch(`/api/regions/${rid}/districts`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: s.name, drawn: s.drawn, vertices: s.vertices }) }).catch(() => {}) } } } else { districtsReady.current = true } }, 600); return () => clearTimeout(t) }, [districts])
  useEffect(() => { const t = setTimeout(() => { if (routesReady.current) { for (const [rid, list] of Object.entries(routes)) { for (const s of list) { fetch(`/api/regions/${rid}/routes`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: s.name, drawn: s.drawn, vertices: s.vertices }) }).catch(() => {}) } } } else { routesReady.current = true } }, 600); return () => clearTimeout(t) }, [routes])

  // ── 加载数据 ──
  useEffect(() => { fetch('/api/nations').then(r => r.json()).then(j => { if (j.code === 200 && j.data) { setNations(j.data); if (!regionNationId && j.data.length) setRegionNationId(j.data[0].nation_id); if (!distNationId && j.data.length) setDistNationId(j.data[0].nation_id); if (!routeNationId && j.data.length) setRouteNationId(j.data[0].nation_id) } }).catch(() => {}) }, [])
  useEffect(() => { fetch('/api/regions').then(r => r.json()).then(j => { if (j.code === 200 && j.data) { const map: Record<string, [number, number][]> = {}; for (const r of j.data) map[r.region_id] = r.vertices || []; for (const id of Object.keys(REGION_NAMES)) if (!map[id]) map[id] = []; setAllVertices(map) } }).catch(() => {}) }, [])
  useEffect(() => { fetch('/api/districts').then(r => r.json()).then(j => { if (j.code === 200 && j.data) { const map: Record<string, SubRegion[]> = {}; for (const id of Object.keys(REGION_NAMES)) map[id] = []; for (const [rid, list] of Object.entries(j.data as Record<string, any[]>)) { map[rid] = list.map((s: any) => ({ name: s.name, drawn: !!s.drawn, vertices: s.vertices || [] })) }; for (const [id, defs] of Object.entries(DEFAULT_DISTRICTS)) { if (!map[id]?.length) map[id] = defs; else { for (const d of defs) { if (!map[id].find((x: SubRegion) => x.name === d.name)) map[id].push(d) } } }; setDistricts(map) } }).catch(() => {}) }, [])
  useEffect(() => { fetch('/api/routes').then(r => r.json()).then(j => { if (j.code === 200 && j.data) { const map: Record<string, SubRegion[]> = {}; for (const [rid, list] of Object.entries(j.data as Record<string, any[]>)) { map[rid] = list.map((s: any) => ({ name: s.name, drawn: !!s.drawn, vertices: s.vertices || [] })) }; setRoutes(map) } }).catch(() => {}) }, [])
  useEffect(() => { fetch('/api/worlds').then(r => r.json()).then(j => { if (j.code === 200 && j.data) { const map: Record<string, World[]> = {}; for (const w of j.data) { const oname = w.owner_name || w.district_name; const key = `${w.region_id}/${oname}`; if (!map[key]) map[key] = []; map[key].push({ name: w.name, position: w.position ?? null, stars: w.stars || [], planetCount: 0, population: '', affiliation: w.affiliation || '', description: w.description || '', planets: w.planets || [] }) }; setWorlds(map) } }).catch(() => {}) }, [])
  useEffect(() => { if (regionNationId) fetch(`/api/regions?nation=${regionNationId}`).then(r => r.json()).then(j => { if (j.code === 200 && j.data) setRegionList(j.data) }).catch(() => {}) }, [regionNationId])
  useEffect(() => { if (distNationId) fetch(`/api/regions?nation=${distNationId}`).then(r => r.json()).then(j => { if (j.code === 200 && j.data) { setDistRegionList(j.data); if (!distRegionId && j.data.length) setDistRegionId(j.data[0].region_id) } }).catch(() => {}) }, [distNationId])
  useEffect(() => { if (distRegionId) setCollapsedDists(new Set((districts[distRegionId] || []).map(s => s.name))) }, [distRegionId])
  useEffect(() => { if (routeNationId) fetch(`/api/regions?nation=${routeNationId}`).then(r => r.json()).then(j => { if (j.code === 200 && j.data) { setRouteRegionList(j.data); if (!routeRegionId && j.data.length) setRouteRegionId(j.data[0].region_id) } }).catch(() => {}) }, [routeNationId])
  useEffect(() => { if (routeRegionId) setCollapsedRoutes(new Set((routes[routeRegionId] || []).map(s => s.name))) }, [routeRegionId])

  // ── 国家绘制 ──
  const selectedNation = nations.find(n => n.nation_id === selectedNationId) || null
  const nationColor = selectedNation?.color || '#818cf8'
  const drawingVertices = (toolMode === 'nation' && selectedNation) ? selectedNation.vertices : undefined
  const isNatDrawing = toolMode === 'nation' && !!selectedNationId

  const handleNatPoint = useCallback((v: THREE.Vector3) => {
    if (!isNatDrawing || !selectedNationId) return
    const point: [number, number] = [parseFloat(v.x.toFixed(2)), parseFloat(v.z.toFixed(2))]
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
    fetch(`/api/nations/${selectedNationId}`, { method: 'DELETE' }).catch(() => {})
    setNations(prev => prev.filter(n => n.nation_id !== selectedNationId))
    setSelectedNationId(null)
  }
  const saveNation = () => {
    if (!selectedNation) return
    fetch(`/api/nations/${selectedNation.nation_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: selectedNation.name, vertices: selectedNation.vertices, color: selectedNation.color }) }).catch(() => {})
  }
  useEffect(() => { if (selectedNation) { const t = setTimeout(saveNation, 400); return () => clearTimeout(t) } }, [selectedNation?.vertices, selectedNation?.color])

  // ── 星区绘制 ──
  const isRegionDrawing = toolMode === 'region' && !!selectedRegionId
  const regionVertices = (toolMode === 'region' && selectedRegionId) ? (allVertices[selectedRegionId] || []) : undefined

  const handleRegionPoint = useCallback((v: THREE.Vector3) => {
    if (!isRegionDrawing || !selectedRegionId) return
    const point: [number, number] = [parseFloat(v.x.toFixed(2)), parseFloat(v.z.toFixed(2))]
    setAllVertices(prev => ({ ...prev, [selectedRegionId]: [...(prev[selectedRegionId] || []), point] }))
  }, [isRegionDrawing, selectedRegionId])

  const handleNewRegion = () => {
    const name = prompt('星区名称：')?.trim(); if (!name) return
    const id = name.toLowerCase().replace(/\s+/g, '_')
    if (allVertices[id]) { alert('已存在'); return }
    setAllVertices(prev => ({ ...prev, [id]: [] }))
    setSelectedRegionId(id)
    fetch(`/api/regions/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, vertices: [], nation_id: regionNationId, color: '#f87171' }) }).then(() => fetch(`/api/regions?nation=${regionNationId}`).then(r => r.json()).then(j => { if (j.code === 200) setRegionList(j.data) })).catch(() => {})
  }
  const handleUndoRegion = () => {
    if (!selectedRegionId) return
    setAllVertices(prev => ({ ...prev, [selectedRegionId]: (prev[selectedRegionId] || []).slice(0, -1) }))
  }
  const handleDeleteRegion = () => {
    if (!selectedRegionId) return
    fetch(`/api/regions/${selectedRegionId}`, { method: 'DELETE' }).catch(() => {})
    setAllVertices(prev => { const n = { ...prev }; delete n[selectedRegionId]; return n })
    setSelectedRegionId(null)
    fetch(`/api/regions?nation=${regionNationId}`).then(r => r.json()).then(j => { if (j.code === 200) setRegionList(j.data) }).catch(() => {})
  }

  // ── 航区绘制 ──
  const isDistDrawing = toolMode === 'district' && selectedDistIdx !== null
  const distList = districts[distRegionId] || []

  const handleDistPoint = useCallback((v: THREE.Vector3) => {
    if (!isDistDrawing || selectedDistIdx === null || !distRegionId) return
    const point: [number, number] = [parseFloat(v.x.toFixed(2)), parseFloat(v.z.toFixed(2))]
    setDistricts(prev => {
      const list = [...(prev[distRegionId] || [])]
      if (selectedDistIdx < list.length) list[selectedDistIdx] = { ...list[selectedDistIdx], drawn: true, vertices: [...list[selectedDistIdx].vertices, point] }
      return { ...prev, [distRegionId]: list }
    })
  }, [isDistDrawing, selectedDistIdx, distRegionId])

  // ── 航道绘制 ──
  const isRouteDrawing = toolMode === 'route' && selectedRouteIdx !== null
  const routeList = routes[routeRegionId] || []

  const handleRoutePoint = useCallback((v: THREE.Vector3) => {
    if (!isRouteDrawing || selectedRouteIdx === null || !routeRegionId) return
    const point: [number, number] = [parseFloat(v.x.toFixed(2)), parseFloat(v.z.toFixed(2))]
    setRoutes(prev => {
      const list = [...(prev[routeRegionId] || [])]
      if (selectedRouteIdx < list.length) list[selectedRouteIdx] = { ...list[selectedRouteIdx], drawn: true, vertices: [...list[selectedRouteIdx].vertices, point] }
      return { ...prev, [routeRegionId]: list }
    })
  }, [isRouteDrawing, selectedRouteIdx, routeRegionId])

  const toggleDistCard = (name: string) => setCollapsedDists(prev => { const n = new Set(prev); if (n.has(name)) n.delete(name); else n.add(name); return n })

  const handleCreateWorld = (districtName: string) => {
    if (!distRegionId) return
    const wk = `${distRegionId}/${districtName}`
    const w: World = { name: '', position: null, stars: [{ name: '', type: 'G', color: '#ffcc44' }], planetCount: 0, population: '', affiliation: '', description: '', planets: [] }
    setWorlds(prev => ({ ...prev, [wk]: [...(prev[wk] || []), w] }))
    // 进入放置模式
    setPlaceWorldKey(wk)
    // 镜头拉近到航区
    const dist = distList.find(s => s.name === districtName)
    if (dist && dist.vertices.length >= 3) {
      const cx = dist.vertices.reduce((s: number, v: [number, number]) => s + v[0], 0) / dist.vertices.length
      const cz = dist.vertices.reduce((s: number, v: [number, number]) => s + v[1], 0) / dist.vertices.length
      const r = Math.max(...dist.vertices.map((v: [number, number]) => Math.abs(v[0] - cx)), ...dist.vertices.map((v: [number, number]) => Math.abs(v[1] - cz))) * 2.5
      const orb = getOrbitRef()
      if (orb) { orb.target.set(cx, 0, cz); orb.object.position.set(cx, Math.max(3, r * 0.6), cz + 0.5); orb.update() }
    }
  }

  // 世界放置点击
  const handleWorldPlace = useCallback((v: THREE.Vector3) => {
    if (!placeWorldKey) return
    const point: [number, number] = [parseFloat(v.x.toFixed(2)), parseFloat(v.z.toFixed(2))]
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

  const handleSaveWorld = (updated: World) => {
    if (!editingWorld) return
    setWorlds(prev => { const l = [...(prev[editingWorld.key] || [])]; l[editingWorld.idx] = updated; return { ...prev, [editingWorld.key]: l } })
    const parts = editingWorld.key.split('/')
    const rid = parts[0]
    const dname = parts.slice(1).join('/')
    const body = JSON.stringify({ region_id: rid, owner_name: dname, name: updated.name, position: updated.position, stars: updated.stars, planets: updated.planets, affiliation: updated.affiliation, description: updated.description })
    fetch('/api/worlds', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
      .then(async r => {
        const text = await r.text()
        try { return JSON.parse(text) } catch { throw new Error('服务器返回非 JSON: ' + text.slice(0, 200)) }
      })
      .then(j => { if (j.code !== 200) { alert('保存失败: ' + j.message); return } })
      .catch(e => { alert('保存请求失败: ' + e.message) })
    setEditingWorld(null)
  }
  const handleNewDistrict = () => {
    const name = prompt('航区名称：')?.trim(); if (!name || !distRegionId) return
    setDistricts(prev => ({ ...prev, [distRegionId]: [...(prev[distRegionId] || []), { name, drawn: false, vertices: [] }] }))
    setCollapsedDists(prev => new Set([...prev, name]))
  }
  const handleNewRoute = () => {
    const name = prompt('航道名称：')?.trim(); if (!name || !routeRegionId) return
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
    const name = distList[selectedDistIdx]?.name
    if (name) fetch(`/api/regions/${distRegionId}/districts/${encodeURIComponent(name)}`, { method: 'DELETE' }).catch(() => {})
    setDistricts(prev => ({ ...prev, [distRegionId]: (prev[distRegionId] || []).filter((_, i) => i !== selectedDistIdx) }))
    setSelectedDistIdx(null)
  }
  const handleDeleteRoute = () => {
    if (selectedRouteIdx === null || !routeRegionId) return
    const name = routeList[selectedRouteIdx]?.name
    if (name) fetch(`/api/regions/${routeRegionId}/routes/${encodeURIComponent(name)}`, { method: 'DELETE' }).catch(() => {})
    setRoutes(prev => ({ ...prev, [routeRegionId]: (prev[routeRegionId] || []).filter((_, i) => i !== selectedRouteIdx) }))
    setSelectedRouteIdx(null)
  }

  const handleDeleteWorld = (districtName: string, worldName: string) => {
    if (!distRegionId) return
    const wk = `${distRegionId}/${districtName}`
    setWorlds(prev => ({ ...prev, [wk]: (prev[wk] || []).filter(w => w.name !== worldName) }))
    fetch(`/api/worlds/${encodeURIComponent(distRegionId)}/${encodeURIComponent(districtName)}/${encodeURIComponent(worldName)}`, { method: 'DELETE' }).catch(() => {})
  }

  // 3D 场景展示哪个星区的航区/航道：优先跟随当前工具选中的星区
  // （此前写死 'wangting'，切换星区后画面不动）
  const activeRegionId =
    (toolMode === 'route' ? routeRegionId || distRegionId : distRegionId || routeRegionId) || 'wangting'

  // ═══════════════════════════════════════════
  return (
    <div className="w-full h-full bg-black relative">
      <style>{`
        .draw-toolbar { transition: transform 0.3s ease, box-shadow 0.3s ease; }
        .draw-toolbar:hover { transform: rotateX(0deg) rotateY(0deg); box-shadow: 0 0 24px rgba(60,160,255,0.2), 4px 4px 36px rgba(0,0,0,0.4); }
        .draw-tool-btn { transition: all 0.2s ease; }
        .draw-tool-btn:hover { border-color: rgba(6,182,212,0.5) !important; color: rgba(240,248,255,0.9) !important; background: rgba(6,182,212,0.12) !important; }
      `}</style>

      <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center bg-black"><div className="w-8 h-8 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" /></div>}>
        <Canvas camera={{ position: [0, 20, 0.5], fov: 35 }} gl={{ antialias: true, alpha: false }}>
          <EditorScene
            regionId={activeRegionId} allVertices={allVertices} districts={districts} routes={routes} worlds={worlds}
            nations={nations} showLayers={showLayers}
            drawingVertices={drawingVertices} drawingColor={nationColor}
            regionVertices={regionVertices} regionColor={selectedRegionId ? (regionList.find((r: any) => r.region_id === selectedRegionId)?.color || '#f87171') : '#f87171'}
            highlightedRegionId={selectedRegionId}
            regionColors={Object.fromEntries(regionList.map((r: any) => [r.region_id, r.color || '#f87171']))}
            distVertices={isDistDrawing && selectedDistIdx !== null && distList[selectedDistIdx] ? distList[selectedDistIdx].vertices : undefined}
            distColor="#fbbf24"
            routeVertices={isRouteDrawing && selectedRouteIdx !== null && routeList[selectedRouteIdx] ? routeList[selectedRouteIdx].vertices : undefined}
            routeColor="#22d3ee"
            onPoint={placeWorldKey ? handleWorldPlace : isNatDrawing ? handleNatPoint : isRegionDrawing ? handleRegionPoint : isDistDrawing ? handleDistPoint : isRouteDrawing ? handleRoutePoint : undefined}
          />
        </Canvas>
      </Suspense>

      {/* 工具栏 + 弹窗 */}
      <div style={{ position: 'absolute', top: 20, left: 24, zIndex: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* 工具栏 */}
        <div style={{ perspective: '600px' }}>
          <div className="draw-toolbar" style={{ display: 'flex', gap: 6, padding: 14, background: 'rgba(6,20,32,0.7)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, transform: 'rotateX(3deg) rotateY(-6deg)', boxShadow: `${glow}, 4px 4px 24px rgba(0,0,0,0.3)` }}>
            {DRAW_TOOLS.map(t => {
              const active = toolMode === t.key
              return (
                <button key={t.key} className="draw-tool-btn" onClick={() => switchTool(active ? null : t.key)}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '10px 14px', borderRadius: 8, cursor: 'pointer', border: `1px solid ${active ? t.color + '70' : 'rgba(255,255,255,0.1)'}`, background: active ? `${t.color}18` : 'rgba(255,255,255,0.04)', color: active ? t.color : 'rgba(255,255,255,0.4)', fontSize: 11, letterSpacing: '0.06em', userSelect: 'none', minWidth: 56 }}>
                  <span style={{ fontSize: 10, opacity: active ? 0.9 : 0.5, letterSpacing: '0.08em' }}>绘制</span>
                  <span style={{ fontWeight: active ? 600 : 400, fontSize: 13 }}>{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── 国家弹窗 ── */}
        {toolMode === 'nation' && <NationPopup {...{ nations, selectedNationId, nationColor, setSelectedNationId, setNations, handleNewNation, handleUndoNat, handleDeleteNat }} />}

        {/* ── 星区弹窗 ── */}
        {toolMode === 'region' && <RegionPopup {...{ nations, regionNationId, regionList, selectedRegionId, setRegionNationId, setSelectedRegionId, setAllVertices, setRegionList, handleNewRegion, handleUndoRegion, handleDeleteRegion }} />}

        {/* ── 航区弹窗 ── */}
        {toolMode === 'district' && <DistrictLeftPopup {...{ nations, distNationId, distRegionList, distRegionId, setDistNationId, setDistRegionId, setSelectedDistIdx }} />}
        {/* ── 航道弹窗 ── */}
        {toolMode === 'route' && <RouteLeftPopup {...{ nations, routeNationId, routeRegionList, routeRegionId, setRouteNationId, setRouteRegionId, setSelectedRouteIdx }} />}
      </div>

      {/* 航区右侧面板 */}
      {toolMode === 'district' && distRegionId && <DistrictRightPanel {...{ distRegionId, distList, worlds, collapsedDists, selectedDistIdx, setSelectedDistIdx, toggleDistCard, handleCreateWorld, handleDeleteWorld, handleEditWorld, handleNewDistrict, handleUndoDist, handleDeleteDist, onEditDistrict: (name: string) => setEditingDistrict(name) }} />}
      {/* 航道右侧面板 */}
      {toolMode === 'route' && routeRegionId && <RouteRightPanel {...{ routeRegionId, routeList, selectedRouteIdx, setSelectedRouteIdx, collapsedRoutes, toggleRouteCard: (name: string) => setCollapsedRoutes(prev => { const n = new Set(prev); if (n.has(name)) n.delete(name); else n.add(name); return n }), handleNewRoute, handleUndoRoute, handleDeleteRoute, onEditWaypoint: (routeName: string, idx: number, pos: [number, number]) => setEditingWaypoint({ routeName, regionId: routeRegionId, idx, pos }) }} />}

      {/* 左下角：顶点坐标 + 绘制说明 */}
      {toolMode && (
        <div style={{ position: 'absolute', bottom: 16, left: 24, zIndex: 20, display: 'flex', flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          {toolMode === 'nation' && selectedNation && !!selectedNation.vertices.length && <VertBox name={selectedNation.name} count={selectedNation.vertices.length} vertices={selectedNation.vertices} color={nationColor} />}
          {toolMode === 'region' && selectedRegionId && !!(allVertices[selectedRegionId] || []).length && <VertBox name={regionList.find((r: any) => r.region_id === selectedRegionId)?.name || selectedRegionId} count={(allVertices[selectedRegionId] || []).length} vertices={allVertices[selectedRegionId] || []} color="#f87171" />}
          {toolMode === 'district' && selectedDistIdx !== null && distList[selectedDistIdx] && !!distList[selectedDistIdx].vertices.length && <VertBox name={distList[selectedDistIdx].name} count={distList[selectedDistIdx].vertices.length} vertices={distList[selectedDistIdx].vertices} color="#fbbf24" />}
          {toolMode === 'route' && selectedRouteIdx !== null && routeList[selectedRouteIdx] && !!routeList[selectedRouteIdx].vertices.length && <VertBox name={routeList[selectedRouteIdx].name} count={routeList[selectedRouteIdx].vertices.length} vertices={routeList[selectedRouteIdx].vertices} color="#22d3ee" />}
          <HelpBox />
        </div>
      )}

      {/* 世界编辑器弹窗 */}
      {editingWorld && (() => { const w = (worlds[editingWorld.key] || [])[editingWorld.idx]; if (!w) return null; return <WorldEditorPopup world={w} onSave={handleSaveWorld} onClose={() => setEditingWorld(null)} /> })()}

      {/* 航区编辑弹窗 */}
      {editingDistrict && <DistrictEditPopup districtName={editingDistrict} regionId={distRegionId} onClose={() => setEditingDistrict(null)} />}

      {/* 航道关键点编辑弹窗 */}
      {editingWaypoint && <WaypointEditPopup routeName={editingWaypoint.routeName} regionId={editingWaypoint.regionId} idx={editingWaypoint.idx} pos={editingWaypoint.pos} onClose={() => setEditingWaypoint(null)} />}

      {/* 右下角图层开关 */}
      <div style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 20, display: 'flex', flexDirection: 'row', gap: 2, background: 'rgba(4,14,22,0.65)', backdropFilter: 'blur(12px)', border: `1px solid ${B}`, borderRadius: 10, padding: 6, boxShadow: glow }}>
        {LAYERS.map(l => {
          const on = showLayers[l.key]
          return <button key={l.key} onClick={() => toggleLayer(l.key)} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 10px', borderRadius: 6, cursor: 'pointer', border: `1px solid ${on ? l.color + '60' : 'rgba(60,160,255,0.08)'}`, background: on ? `${l.color}10` : 'transparent', color: on ? l.color : 'rgba(255,255,255,0.2)', fontSize: 12, letterSpacing: '0.05em', transition: 'all 0.2s', userSelect: 'none', whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 13, opacity: on ? 1 : 0.4 }}>{l.icon}</span>
            <span style={{ fontWeight: on ? 500 : 400 }}>{l.label}</span>
          </button>
        })}
      </div>
    </div>
  )
}
