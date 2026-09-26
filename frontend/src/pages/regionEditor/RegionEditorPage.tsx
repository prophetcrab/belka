import { useState, useEffect, Suspense, useCallback, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import EditorScene, { getOrbitRef } from './EditorScene'
import { REGION_NAMES } from './types'
import type { SubRegion, World } from './types'
import WorldEditorPopup from './WorldEditorPopup'

interface Nation { nation_id: string; name: string; color: string; vertices: [number, number][] }

const DEFAULT_DISTRICTS: Record<string, SubRegion[]> = {
  wangting: [
    { name: '王庭航区', drawn: false, vertices: [] },
    { name: '芬里尔航区', drawn: false, vertices: [] },
    { name: '安维拉-格罗顿航区', drawn: false, vertices: [] },
    { name: '阿罗哈尔航区', drawn: false, vertices: [] },
  ],
}

const DRAW_TOOLS = [
  { key: 'nation',   label: '国家', color: '#818cf8' },
  { key: 'region',   label: '星区', color: '#f87171' },
  { key: 'district', label: '航区', color: '#fbbf24' },
  { key: 'route',    label: '航道', color: '#67e8f9' },
] as const

const LAYERS = [
  { key: 'nation',   label: '国家', color: '#818cf8', icon: '◈' },
  { key: 'region',   label: '星区', color: '#f87171', icon: '⬡' },
  { key: 'district', label: '航区', color: '#fbbf24', icon: '▣' },
  { key: 'route',    label: '航道', color: '#67e8f9', icon: '▤' },
  { key: 'world',    label: '世界', color: '#ffcc44', icon: '✦' },
] as const
type LayerKey = typeof LAYERS[number]['key']

const B = 'rgba(60,160,255,0.12)'
const BH = 'rgba(60,160,255,0.3)'
const glow = '0 0 8px rgba(60,160,255,0.06)'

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
            regionId="wangting" allVertices={allVertices} districts={districts} routes={routes} worlds={worlds}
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

// ═══════════════════════════════════════════
// 子组件
// ═══════════════════════════════════════════

function VertBox({ name, count, vertices }: { name: string; count: number; vertices: [number, number][]; color: string }) {
  return (
    <div style={{ background: 'rgba(4,14,22,0.65)', backdropFilter: 'blur(12px)', border: '1px solid rgba(180,210,240,0.12)', borderRadius: 8, padding: '10px 14px', fontSize: 13, fontFamily: 'Consolas, monospace', color: 'rgba(200, 220, 240, 0.76)', lineHeight: 1.8, letterSpacing: '0.03em', maxHeight: 220, overflow: 'auto', minWidth: 200 }}>
      <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', marginBottom: 6, letterSpacing: '0.1em', fontWeight: 600 }}>{name} · {count}顶点</div>
      {vertices.map((v, i) => <div key={i} style={{ color: i === vertices.length - 1 ? 'rgba(255,255,255,0.75)' : undefined }}>[{v[0].toFixed(2)}, {v[1].toFixed(2)}]</div>)}
    </div>
  )
}

function HelpBox() {
  return (
    <div style={{ background: 'rgba(4,14,22,0.8)', backdropFilter: 'blur(10px)', border: '1px solid rgba(180,210,240,0.1)', borderRadius: 8, padding: '8px 12px', fontSize: 11, lineHeight: 1.9, color: 'rgba(140, 190, 210, 0.66)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
      <div style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.66)', marginBottom: 2, letterSpacing: '0.1em', fontWeight: 600 }}>绘制说明</div>
      点击星图 → 放置顶点<br />撤销按钮 → 移除上一点<br />左键拖拽 → 平移<br />滚轮 → 缩放
    </div>
  )
}

function btnSm(color: string, disabled?: boolean): React.CSSProperties {
  return { flex: 1, padding: '7px 8px', borderRadius: 6, cursor: disabled ? 'default' : 'pointer', border: `1px solid ${color}35`, background: `${color}0c`, color: disabled ? 'rgba(255,255,255,0.15)' : color, fontSize: 11, letterSpacing: '0.05em', textAlign: 'center' as const, fontWeight: 500, opacity: disabled ? 0.4 : 1, transition: 'all 0.15s' }
}

function NationPopup({ nations, selectedNationId, nationColor, setSelectedNationId, setNations, handleNewNation, handleUndoNat, handleDeleteNat }: any) {
  return (
    <div style={{ perspective: '600px' }}>
      <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: `${glow}, 0 4px 24px rgba(0,0,0,0.3)` }}>
        <div style={{ fontSize: 13, color: nationColor, letterSpacing: '0.1em', fontWeight: 600, textAlign: 'center' }}>国家列表</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflow: 'auto' }}>
          {nations.map((n: Nation) => {
            const sel = n.nation_id === selectedNationId
            return (
              <div key={n.nation_id} onClick={() => setSelectedNationId(sel ? null : n.nation_id)} style={{ padding: '10px 12px', borderRadius: 7, cursor: 'pointer', border: sel ? `1px solid ${BH}` : `1px solid rgba(60,160,255,0.06)`, background: sel ? 'rgba(60,160,255,0.06)' : 'rgba(255,255,255,0.015)', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s', userSelect: 'none' }}>
                <input type="color" value={n.color} onClick={e => e.stopPropagation()} onChange={e => setNations((prev: Nation[]) => prev.map(x => x.nation_id === n.nation_id ? { ...x, color: e.target.value } : x))} style={{ width: 18, height: 18, borderRadius: 4, border: '1px solid rgba(60,160,255,0.12)', cursor: 'pointer', padding: 0, background: 'transparent' }} />
                <span style={{ fontSize: 13, color: sel ? '#e0ecf8' : 'rgba(200,215,230,0.55)', fontWeight: sel ? 600 : 400, flex: 1 }}>{n.name}</span>
                <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)' }}>{n.vertices.length}点</span>
              </div>
            )
          })}
          {!nations.length && <div style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 16, fontStyle: 'italic' }}>暂无国家，点击下方「新建国家」</div>}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={handleNewNation} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建国家</button>
          <button onClick={handleUndoNat} disabled={!nations.find((n: Nation) => n.nation_id === selectedNationId)?.vertices.length} style={btnSm('#fbbf24', !nations.find((n: Nation) => n.nation_id === selectedNationId)?.vertices.length)}>↩ 撤销上一点</button>
          <button onClick={handleDeleteNat} disabled={!selectedNationId} style={btnSm('#f87171', !selectedNationId)}>✕ 删除选中</button>
        </div>
      </div>
    </div>
  )
}

function RegionPopup({ nations, regionNationId, regionList, selectedRegionId, setRegionNationId, setSelectedRegionId, setRegionList, handleNewRegion, handleUndoRegion, handleDeleteRegion }: any) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 选择国家 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择国家</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 100, overflow: 'auto' }}>
            {nations.map((n: Nation) => {
              const sel = n.nation_id === regionNationId
              return <div key={n.nation_id} onClick={() => { setRegionNationId(n.nation_id); setSelectedRegionId(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 星区列表 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>星区列表</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflow: 'auto' }}>
            {regionList.map((r: any) => {
              const sel = r.region_id === selectedRegionId
              return (
                <div key={r.region_id} onClick={() => setSelectedRegionId(sel ? null : r.region_id)} style={{ padding: '10px 12px', borderRadius: 7, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s', userSelect: 'none' }}>
                  <input type="color" value={r.color || '#f87171'} onClick={e => e.stopPropagation()} onChange={e => { const color = e.target.value; fetch(`/api/regions/${r.region_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ color }) }).catch(() => {}); setRegionList((prev: any[]) => prev.map(x => x.region_id === r.region_id ? { ...x, color } : x)) }} style={{ width: 18, height: 18, borderRadius: 4, border: '1px solid rgba(60,160,255,0.12)', cursor: 'pointer', padding: 0, background: 'transparent' }} />
                  <span style={{ fontSize: 13, color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.5)', fontWeight: sel ? 600 : 400, flex: 1 }}>{r.name}</span>
                  <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)' }}>{(r.vertices || []).length}点</span>
                </div>
              )
            })}
            {!regionList.length && <div style={{ fontSize: 12, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 12, fontStyle: 'italic' }}>该国家下暂无星区</div>}
          </div>
          <div style={{ display: 'flex', gap: 4, paddingTop: 4, borderTop: '1px solid rgba(180,210,240,0.08)' }}>
            <button onClick={handleNewRegion} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建星区</button>
            <button onClick={handleUndoRegion} disabled={!selectedRegionId || !(regionList.find((r: any) => r.region_id === selectedRegionId)?.vertices || []).length} style={btnSm('#fbbf24', !selectedRegionId || !(regionList.find((r: any) => r.region_id === selectedRegionId)?.vertices || []).length)}>↩ 撤销上一点</button>
            <button onClick={handleDeleteRegion} disabled={!selectedRegionId} style={btnSm('#f87171', !selectedRegionId)}>✕ 删除选中</button>
          </div>
          {selectedRegionId && <div style={{ fontSize: 10, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.06em', textAlign: 'center' }}>已选中：{regionList.find((r: any) => r.region_id === selectedRegionId)?.name}</div>}
        </div>
      </div>
    </div>
  )
}

function DistrictLeftPopup({ nations, distNationId, distRegionList, distRegionId, setDistNationId, setDistRegionId, setSelectedDistIdx }: any) {
  const B = 'rgba(60,160,255,0.12)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 选择国家 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择国家</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 100, overflow: 'auto' }}>
            {nations.map((n: Nation) => {
              const sel = n.nation_id === distNationId
              return <div key={n.nation_id} onClick={() => { setDistNationId(n.nation_id); setDistRegionId(''); setSelectedDistIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 选择星区 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择星区</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 150, overflow: 'auto' }}>
            {distRegionList.map((r: any) => {
              const sel = r.region_id === distRegionId
              return <div key={r.region_id} onClick={() => { setDistRegionId(r.region_id); setSelectedDistIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{r.name}</div>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function DistrictRightPanel({ distList, distRegionId, worlds, collapsedDists, selectedDistIdx, setSelectedDistIdx, toggleDistCard, handleCreateWorld, handleDeleteWorld, handleEditWorld, handleNewDistrict, handleUndoDist, handleDeleteDist, onEditDistrict }: any) {
  const B = 'rgba(180,210,240,0.12)'
  const selBorder = 'rgba(60,160,255,0.25)'
  return (
    <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 20, width: 340, height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', background: 'rgba(8,18,28,0.7)', backdropFilter: 'blur(20px) saturate(1.2)', border: '1px solid rgba(60,160,255,0.12)', borderRadius: 14, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
      {/* 标题栏 */}
      <div style={{ padding: '14px 14px 12px', borderBottom: `1px solid ${B}`, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 4, height: 18, background: 'linear-gradient(180deg, rgba(60,160,255,0.6), rgba(180,210,240,0.3))', borderRadius: 2 }} />
        <span style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.08em', fontWeight: 600 }}>航区</span>
        <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)', letterSpacing: '0.06em' }}>— {distList.length}个</span>
      </div>

      {/* 卡片列表 */}
      <div style={{ flex: 1, overflow: 'auto', padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {distList.map((sr: SubRegion, i: number) => {
          const wk = `${distRegionId}/${sr.name}`
          const wList = worlds[wk] || []
          const collapsed = collapsedDists.has(sr.name)
          const sel = selectedDistIdx === i
          return (
            <div key={sr.name}
              onMouseEnter={e => {
                if (sel) return; const t = e.currentTarget as HTMLElement
                t.style.borderColor = 'rgba(60,160,255,0.4)'; t.style.background = 'rgba(60,160,255,0.05)'; t.style.boxShadow = '0 0 16px rgba(60,160,255,0.18), inset 0 0 12px rgba(60,160,255,0.04)'
              }}
              onMouseLeave={e => {
                if (sel) return; const t = e.currentTarget as HTMLElement
                t.style.borderColor = 'rgba(180,210,240,0.05)'; t.style.background = 'rgba(255,255,255,0.01)'; t.style.boxShadow = 'none'
              }}
              style={{
                borderRadius: 10, overflow: 'hidden', flexShrink: 0, cursor: 'pointer',
                border: sel ? `1px solid ${selBorder}` : `1px solid rgba(60,160,255,0.1)`,
                background: sel ? 'rgba(180,210,240,0.04)' : 'rgba(255,255,255,0.01)',
                boxShadow: sel ? '0 0 14px rgba(60,160,255,0.12)' : '0 0 6px rgba(60,160,255,0.04)',
                transition: 'all 0.25s ease',
              }}>
              <div style={{
                padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8,
                userSelect: 'none',
                background: 'transparent',
              }}>
                <span onClick={() => toggleDistCard(sr.name)} style={{
                  fontSize: 10, color: sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)',
                  cursor: 'pointer', transition: 'transform 0.25s ease, color 0.2s',
                  transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                  lineHeight: 1, padding: '3px 5px', borderRadius: 4,
                }}
                  onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(60,160,255,0.6)'}
                  onMouseLeave={e => (e.target as HTMLElement).style.color = sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)'}
                >▶</span>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: sel ? 'rgba(60,160,255,0.5)' : 'rgba(60,160,255,0.18)', flexShrink: 0, transition: 'all 0.2s', boxShadow: sel ? '0 0 6px rgba(180,210,240,0.3)' : 'none' }} />
                <span onClick={() => setSelectedDistIdx(sel ? null : i)} style={{
                  fontSize: 13, cursor: 'pointer', flex: 1, fontWeight: sel ? 600 : 400,
                  color: sel ? 'rgba(220,235,250,0.8)' : 'rgba(180,210,240,0.45)',
                  letterSpacing: '0.04em', transition: 'color 0.2s',
                }}>{sr.name}</span>
                <button onClick={(e) => { e.stopPropagation(); onEditDistrict(sr.name) }} style={{
                  fontSize: 10, padding: '2px 8px', borderRadius: 4, cursor: 'pointer',
                  border: '1px solid rgba(6,182,212,0.15)', background: 'rgba(6,182,212,0.04)',
                  color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em',
                  transition: 'all 0.2s', lineHeight: 1.4,
                }}
                  onMouseEnter={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(6,182,212,0.5)'; t.style.background = 'rgba(6,182,212,0.14)'; t.style.color = 'rgba(6,182,212,0.8)' }}
                  onMouseLeave={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(6,182,212,0.15)'; t.style.background = 'rgba(6,182,212,0.04)'; t.style.color = 'rgba(6,182,212,0.45)' }}
                >编辑</button>
                <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)', fontFamily: 'Consolas, monospace', letterSpacing: '0.06em', background: 'rgba(255,255,255,0.02)', padding: '2px 6px', borderRadius: 3 }}>
                  {sr.vertices.length}
                </span>
                {sel && <span style={{ fontSize: 9, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.08em' }}>● 绘制中</span>}
              </div>
              {!collapsed && (
                <div style={{ padding: '2px 12px 12px 32px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ width: '100%', height: 1, background: 'rgba(180,210,240,0.04)', marginBottom: 2 }} />
                  {wList.map((w: World, wi: number) => (
                    <div key={wi} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '4px 8px', borderRadius: 5, background: 'rgba(255,255,255,0.012)', transition: 'background 0.15s', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.012)'}
                      onDoubleClick={() => handleEditWorld(sr.name, w.name)}
                      title="双击编辑"
                    >
                      <span style={{ fontSize: 9, color: 'rgba(60, 160, 255, 0.55)', flexShrink: 0 }}>✦</span>
                      <span style={{ flex: 1, fontSize: 11, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.03em' }}>{w.name || '(未命名)'}</span>
                      <button onClick={() => handleDeleteWorld(sr.name, w.name)}
                        style={{ padding: '2px 6px', fontSize: 10, background: 'transparent', color: 'rgba(248, 113, 113, 0.55)', border: 'none', borderRadius: 3, cursor: 'pointer', transition: 'color 0.15s', lineHeight: 1 }}
                        onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(248,113,113,0.6)'}
                        onMouseLeave={e => (e.target as HTMLElement).style.color = 'rgba(248,113,113,0.2)'}
                      >✕</button>
                    </div>
                  ))}
                  <button onClick={() => handleCreateWorld(sr.name)} style={{
                    padding: '6px 12px', borderRadius: 6, fontSize: 11, cursor: 'pointer',
                    border: `1px dashed rgba(180,210,240,0.12)`, background: 'rgba(180,210,240,0.02)',
                    color: 'rgba(60, 160, 255, 0.66)', letterSpacing: '0.05em',
                    transition: 'all 0.2s', textAlign: 'left',
                  }}
                    onMouseEnter={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.3)'; t.style.color = 'rgba(60,160,255,0.6)'; t.style.background = 'rgba(180,210,240,0.05)' }}
                    onMouseLeave={e => { const t = e.target as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.12)'; t.style.color = 'rgba(60,160,255,0.35)'; t.style.background = 'rgba(180,210,240,0.02)' }}
                  >+ 新建世界</button>
                </div>
              )}
            </div>
          )
        })}
        {!distList.length && (
          <div style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 32, fontStyle: 'italic', letterSpacing: '0.04em' }}>
            该星区下暂无航区
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div style={{ padding: '10px 12px', borderTop: `1px solid ${B}`, flexShrink: 0, display: 'flex', gap: 5 }}>
        <button onClick={handleNewDistrict} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建航区</button>
        <button onClick={handleUndoDist} disabled={selectedDistIdx === null || !distList[selectedDistIdx]?.vertices.length}
          style={btnSm('#fbbf24', selectedDistIdx === null || !distList[selectedDistIdx]?.vertices.length)}>↩ 撤销上一点</button>
        <button onClick={handleDeleteDist} disabled={selectedDistIdx === null}
          style={btnSm('#f87171', selectedDistIdx === null)}>✕ 删除选中</button>
      </div>
    </div>
  )
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.08em', fontWeight: 600 }}>{label}</span>
      {children}
    </div>
  )
}

function DistrictEditPopup({ districtName, regionId, onClose }: { districtName: string; regionId: string; onClose: () => void }) {
  const [hovered, setHovered] = useState(false)
  const [capital, setCapital] = useState('')
  const [innerWorlds, setInnerWorlds] = useState('')
  const [outerWorlds, setOuterWorlds] = useState('')
  const [inhabitedWorlds, setInhabitedWorlds] = useState('')
  const [otherWorlds, setOtherWorlds] = useState('')
  const [population, setPopulation] = useState('')
  const [description, setDescription] = useState('')
  const [importantWorlds, setImportantWorlds] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  // 保留已绘制的多边形顶点：本弹窗只编辑属性，保存时必须回传，否则会被覆盖为空
  const [vertices, setVertices] = useState<[number, number][]>([])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      fetch(`/api/regions/${regionId}/districts`).then(r => r.json()),
      fetch(`/api/worlds?region=${regionId}`).then(r => r.json()),
    ]).then(([dj, wj]) => {
      if (dj.code === 200 && dj.data) {
        const d = (dj.data as any[]).find((d: any) => d.name === districtName)
        if (d) {
          setCapital(d.capital || '')
          setInnerWorlds(d.inner_worlds || '')
          setOuterWorlds(d.outer_worlds || '')
          setInhabitedWorlds(d.inhabited_worlds || '')
          setOtherWorlds(d.other_worlds || '')
          setPopulation(d.population || '')
          setDescription(d.description || '')
          setVertices(Array.isArray(d.vertices) ? d.vertices : [])
        }
      }
      if (wj.code === 200 && wj.data) {
        setImportantWorlds((wj.data as any[]).filter((w: any) =>
          (w.owner_name || w.district_name) === districtName
        ))
      }
    }).catch(() => {}).finally(() => setLoading(false))
  }, [districtName, regionId])

  const handleSave = () => {
    fetch(`/api/regions/${regionId}/districts`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: districtName,
        drawn: vertices.length > 0,
        vertices,
        capital,
        inner_worlds: innerWorlds,
        outer_worlds: outerWorlds,
        inhabited_worlds: inhabitedWorlds,
        other_worlds: otherWorlds,
        population,
        description,
      }),
    }).then(r => r.json()).then(j => {
      if (j.code === 200) onClose()
      else alert('保存失败: ' + j.message)
    }).catch(e => { alert('保存请求失败: ' + e.message) })
  }

  const inS: React.CSSProperties = {
    padding: '8px 12px', borderRadius: 6,
    border: '1px solid rgba(6,182,212,0.15)',
    background: 'rgba(0,0,0,0.25)',
    color: 'rgba(220,240,255,0.85)', fontSize: 14,
    outline: 'none', width: '100%', boxSizing: 'border-box',
    letterSpacing: '0.03em',
    transition: 'border-color 0.2s',
  }

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.5)',
    }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{ transformStyle: 'preserve-3d' }}>
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 18,
            background: hovered ? 'rgba(6,182,212,0.22)' : 'rgba(6,182,212,0.1)',
            filter: 'blur(12px)', pointerEvents: 'none', transition: 'background 0.4s ease',
          }} />
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              width: 560, borderRadius: 16, position: 'relative',
              border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
              background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
              backdropFilter: 'blur(8px)',
              boxShadow: hovered
                ? '0 0 80px -20px rgba(6,182,212,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.2)'
                : '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.12)',
              transition: 'all 0.4s ease',
            }}>
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)', pointerEvents: 'none',
            }} />
            <div style={{
              position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4,
              border: '1.5px solid rgba(6,182,212,0.8)',
              boxShadow: '0 0 20px -4px rgba(6,182,212,0.6), 0 0 40px -10px rgba(6,182,212,0.3), inset 0 0 24px -10px rgba(6,182,212,0.4)',
            }} />
            <div style={{
              position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4,
              border: '1px solid rgba(6,182,212,0.45)',
              boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'relative', zIndex: 3, margin: 10, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)',
              border: '1px solid rgba(6,182,212,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
              padding: 24, display: 'flex', flexDirection: 'column', gap: 18,
              maxHeight: '80vh', overflow: 'auto',
            }}>
              {/* 标题栏 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <div style={{ fontSize: 20, color: 'rgba(6, 182, 212, 0.88)', letterSpacing: '0.1em', fontWeight: 600 }}>编辑航区</div>
                <span style={{ fontSize: 14, color: 'rgba(200, 220, 240, 0.66)', letterSpacing: '0.04em' }}>— {districtName}</span>
                <div style={{ flex: 1 }} />
                <button onClick={onClose} style={{
                  padding: '8px 18px', borderRadius: 6, cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)',
                  color: 'rgba(255, 255, 255, 0.66)', fontSize: 14,
                }}>取消</button>
                <button onClick={handleSave} style={{
                  padding: '8px 24px', borderRadius: 6, cursor: 'pointer',
                  border: '1px solid rgba(6,182,212,0.3)', background: 'rgba(6,182,212,0.12)',
                  color: 'rgba(6,182,212,0.8)', fontSize: 14, fontWeight: 500,
                }}>保存</button>
              </div>

              {loading ? (
                <div style={{ minHeight: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(6, 182, 212, 0.55)', fontSize: 14 }}>
                  加载中...
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* 基本信息卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 14,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                    }}>基本信息</div>

                    <FieldRow label="航区首府">
                      <input value={capital} onChange={e => setCapital(e.target.value)}
                        placeholder="首府名称" style={inS}
                        onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                      />
                    </FieldRow>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <FieldRow label="内域世界">
                        <input value={innerWorlds} onChange={e => setInnerWorlds(e.target.value)}
                          placeholder="例如：60,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="外域世界">
                        <input value={outerWorlds} onChange={e => setOuterWorlds(e.target.value)}
                          placeholder="例如：500,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="有人世界">
                        <input value={inhabitedWorlds} onChange={e => setInhabitedWorlds(e.target.value)}
                          placeholder="例如：2 亿" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="其他世界">
                        <input value={otherWorlds} onChange={e => setOtherWorlds(e.target.value)}
                          placeholder="例如：10,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                    </div>

                    <FieldRow label="航区人口">
                      <input value={population} onChange={e => setPopulation(e.target.value)}
                        placeholder="例如：~9×10¹⁵（9,000 万亿）" style={inS}
                        onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                      />
                    </FieldRow>
                  </div>

                  {/* 航区介绍卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 10,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                    }}>航区介绍</div>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="在这里输入航区的介绍文字..."
                      style={{
                        ...inS, height: 160, resize: 'vertical',
                        fontFamily: 'inherit', lineHeight: 1.6,
                      }}
                      onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                      onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                    />
                  </div>

                  {/* 重要世界卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 10,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      重要世界
                      <span style={{ fontSize: 11, fontWeight: 400, color: 'rgba(6, 182, 212, 0.55)' }}>
                        {importantWorlds.length} 个
                      </span>
                    </div>

                    {importantWorlds.length === 0 ? (
                      <div style={{
                        padding: '20px 0', textAlign: 'center',
                        color: 'rgba(6, 182, 212, 0.55)', fontSize: 13, letterSpacing: '0.04em',
                      }}>暂无世界，请在编辑器中添加</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {importantWorlds.map((w: any, i: number) => {
                          const starCount = w.stars?.length || 1
                          const planetCount = w.planets?.length || 0
                          const primaryStar = w.stars?.[0] || { name: '', type: '?', color: '#ffcc44' }
                          return (
                            <div key={i} style={{
                              padding: '10px 14px', borderRadius: 8,
                              border: '1px solid rgba(6,182,212,0.1)',
                              background: 'rgba(6,182,212,0.02)',
                              display: 'flex', alignItems: 'center', gap: 10,
                            }}>
                              <span style={{
                                width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                                background: primaryStar.color || '#ffcc44',
                                boxShadow: `0 0 8px ${primaryStar.color || '#ffcc44'}60`,
                              }} />
                              <span style={{
                                fontSize: 14, fontWeight: 500, letterSpacing: '0.04em',
                                color: 'rgba(220,240,255,0.8)',
                              }}>{w.name || '(未命名)'}</span>
                              <span style={{
                                fontSize: 10, padding: '2px 6px', borderRadius: 3,
                                background: 'rgba(6,182,212,0.08)',
                                color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em',
                              }}>{primaryStar.type}型{starCount > 1 ? ` +${starCount - 1}` : ''}</span>
                              {planetCount > 0 && (
                                <span style={{ fontSize: 11, letterSpacing: '0.04em', color: 'rgba(200, 220, 240, 0.66)' }}>
                                  {planetCount} 颗行星
                                </span>
                              )}
                              {w.affiliation && (
                                <span style={{ fontSize: 11, marginLeft: 'auto', color: 'rgba(200, 220, 240, 0.55)', letterSpacing: '0.04em' }}>
                                  {w.affiliation}
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function WaypointEditPopup({ routeName, regionId: _regionId, idx, pos, onClose }: { routeName: string; regionId: string; idx: number; pos: [number, number]; onClose: () => void }) {
  const [hovered, setHovered] = useState(false)
  const wptName = `${routeName}·#${idx + 1}`

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{ transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', inset: -6, borderRadius: 18, background: hovered ? 'rgba(34,211,238,0.22)' : 'rgba(34,211,238,0.1)', filter: 'blur(12px)', pointerEvents: 'none', transition: 'background 0.4s ease' }} />
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              width: 480, borderRadius: 16, position: 'relative',
              border: hovered ? '1px solid rgba(34,211,238,0.5)' : '1px solid rgba(34,211,238,0.25)',
              background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
              backdropFilter: 'blur(8px)',
              boxShadow: hovered ? '0 0 80px -20px rgba(34,211,238,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(34,211,238,0.2)' : '0 0 60px -20px rgba(34,211,238,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(34,211,238,0.12)',
              transition: 'all 0.4s ease',
            }}>
            <div style={{ position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5, background: 'linear-gradient(90deg, transparent, rgba(34,211,238,0.4), transparent)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4, border: '1.5px solid rgba(34,211,238,0.8)', boxShadow: '0 0 20px -4px rgba(34,211,238,0.6), 0 0 40px -10px rgba(34,211,238,0.3), inset 0 0 24px -10px rgba(34,211,238,0.4)' }} />
            <div style={{ position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4, border: '1px solid rgba(34,211,238,0.45)', boxShadow: '0 0 10px -2px rgba(34,211,238,0.3)' }} />
            <div style={{
              position: 'relative', zIndex: 3, margin: 10, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)', border: '1px solid rgba(34,211,238,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(34,211,238,0.1)',
              padding: 24, display: 'flex', flexDirection: 'column', gap: 18,
            }}>
              {/* 标题栏 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <div style={{ fontSize: 20, color: 'rgba(34, 211, 238, 0.88)', letterSpacing: '0.1em', fontWeight: 600 }}>航道关键点</div>
                <span style={{ fontSize: 14, color: 'rgba(200, 220, 240, 0.66)', letterSpacing: '0.04em' }}>— {wptName}</span>
                <div style={{ flex: 1 }} />
                <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255, 255, 255, 0.66)', fontSize: 14 }}>关闭</button>
              </div>

              {/* 基本信息 */}
              <div style={{ padding: 16, borderRadius: 10, border: '1px solid rgba(34,211,238,0.15)', background: 'rgba(34,211,238,0.04)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', color: 'rgba(34, 211, 238, 0.76)', paddingBottom: 8, borderBottom: '1px solid rgba(34,211,238,0.1)' }}>坐标信息</div>
                <div style={{ display: 'flex', gap: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>X</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>{pos[0].toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>Z</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>{pos[1].toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.66)', letterSpacing: '0.06em' }}>序号</span>
                    <span style={{ fontSize: 15, color: 'rgba(220, 240, 255, 0.88)', fontFamily: 'Consolas, monospace' }}>#{idx + 1} / 所属 {routeName}</span>
                  </div>
                </div>
              </div>

              {/* 编辑内容 —— 待定 */}
              <div style={{
                padding: 32, borderRadius: 10,
                border: '1px dashed rgba(34,211,238,0.12)',
                background: 'rgba(34,211,238,0.02)',
                textAlign: 'center',
                color: 'rgba(34, 211, 238, 0.55)', fontSize: 14,
                letterSpacing: '0.06em', fontStyle: 'italic',
              }}>
                编辑内容待定...
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function RouteLeftPopup({ nations, routeNationId, routeRegionList, routeRegionId, setRouteNationId, setRouteRegionId, setSelectedRouteIdx }: any) {
  const B = 'rgba(34,211,238,0.15)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择国家</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 100, overflow: 'auto' }}>
            {nations.map((n: any) => {
              const sel = n.nation_id === routeNationId
              return <div key={n.nation_id} onClick={() => { setRouteNationId(n.nation_id); setRouteRegionId(''); setSelectedRouteIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(34,211,238,0.3)' : '1px solid rgba(34,211,238,0.06)', background: sel ? 'rgba(34,211,238,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择星区</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 150, overflow: 'auto' }}>
            {routeRegionList.map((r: any) => {
              const sel = r.region_id === routeRegionId
              return <div key={r.region_id} onClick={() => { setRouteRegionId(r.region_id); setSelectedRouteIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(34,211,238,0.3)' : '1px solid rgba(34,211,238,0.06)', background: sel ? 'rgba(34,211,238,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{r.name}</div>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function RouteRightPanel({ routeRegionId: _routeRegionId, routeList, selectedRouteIdx, setSelectedRouteIdx, collapsedRoutes, toggleRouteCard, handleNewRoute, handleUndoRoute, handleDeleteRoute, onEditWaypoint }: any) {
  const B = 'rgba(180,210,240,0.12)'
  const selBorder = 'rgba(34,211,238,0.3)'
  return (
    <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 20, width: 340, height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', background: 'rgba(8,18,28,0.7)', backdropFilter: 'blur(20px) saturate(1.2)', border: '1px solid rgba(34,211,238,0.12)', borderRadius: 14, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 14px 12px', borderBottom: `1px solid ${B}`, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 4, height: 18, background: 'linear-gradient(180deg, rgba(34,211,238,0.6), rgba(103,232,249,0.3))', borderRadius: 2 }} />
        <span style={{ fontSize: 13, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.08em', fontWeight: 600 }}>航道</span>
        <span style={{ fontSize: 10, color: 'rgba(34, 211, 238, 0.55)', letterSpacing: '0.06em' }}>— {routeList.length}条</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {routeList.map((sr: SubRegion, i: number) => {
          const collapsed = collapsedRoutes.has(sr.name)
          const sel = selectedRouteIdx === i
          const waypoints: [number, number][] = sr.vertices || []
          return (
            <div key={sr.name}
              onMouseEnter={e => { if (sel) return; const t = e.currentTarget as HTMLElement; t.style.borderColor = 'rgba(34,211,238,0.4)'; t.style.background = 'rgba(34,211,238,0.05)'; t.style.boxShadow = '0 0 16px rgba(34,211,238,0.18), inset 0 0 12px rgba(34,211,238,0.04)' }}
              onMouseLeave={e => { if (sel) return; const t = e.currentTarget as HTMLElement; t.style.borderColor = 'rgba(180,210,240,0.05)'; t.style.background = 'rgba(255,255,255,0.01)'; t.style.boxShadow = 'none' }}
              style={{ borderRadius: 10, overflow: 'hidden', flexShrink: 0, cursor: 'pointer', border: sel ? `1px solid ${selBorder}` : `1px solid rgba(34,211,238,0.1)`, background: sel ? 'rgba(34,211,238,0.04)' : 'rgba(255,255,255,0.01)', boxShadow: sel ? '0 0 14px rgba(34,211,238,0.12)' : '0 0 6px rgba(34,211,238,0.04)', transition: 'all 0.25s ease' }}>
              <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8, userSelect: 'none' }}>
                <span onClick={() => toggleRouteCard(sr.name)} style={{ fontSize: 10, color: sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)', cursor: 'pointer', transition: 'transform 0.25s ease, color 0.2s', transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)', lineHeight: 1, padding: '3px 5px', borderRadius: 4 }}
                  onMouseEnter={e => (e.target as HTMLElement).style.color = 'rgba(34,211,238,0.6)'}
                  onMouseLeave={e => (e.target as HTMLElement).style.color = sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)'}
                >▶</span>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: sel ? 'rgba(34,211,238,0.5)' : 'rgba(34,211,238,0.18)', flexShrink: 0, transition: 'all 0.2s', boxShadow: sel ? '0 0 6px rgba(103,232,249,0.3)' : 'none' }} />
                <span onClick={() => setSelectedRouteIdx(sel ? null : i)} style={{ fontSize: 13, cursor: 'pointer', flex: 1, fontWeight: sel ? 600 : 400, color: sel ? 'rgba(220,235,250,0.8)' : 'rgba(180,210,240,0.45)', letterSpacing: '0.04em', transition: 'color 0.2s' }}>{sr.name}</span>
                <span style={{ fontSize: 10, color: 'rgba(34, 211, 238, 0.55)', fontFamily: 'Consolas, monospace', letterSpacing: '0.06em', background: 'rgba(255,255,255,0.02)', padding: '2px 6px', borderRadius: 3 }}>{waypoints.length}</span>
                {sel && <span style={{ fontSize: 9, color: 'rgba(34, 211, 238, 0.76)', letterSpacing: '0.08em' }}>● 绘制中</span>}
              </div>
              {!collapsed && (
                <div style={{ padding: '2px 12px 12px 32px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ width: '100%', height: 1, background: 'rgba(180,210,240,0.04)', marginBottom: 2 }} />
                  {waypoints.length === 0 ? (
                    <div style={{ padding: '8px 0', textAlign: 'center', fontSize: 11, color: 'rgba(34, 211, 238, 0.35)', letterSpacing: '0.04em', fontStyle: 'italic' }}>暂无关键点，请先在星图上绘制</div>
                  ) : (
                    waypoints.map((wp, wi) => (
                      <div key={wi} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '4px 8px', borderRadius: 5, background: 'rgba(255,255,255,0.012)', transition: 'background 0.15s', cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(34,211,238,0.04)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.012)'}
                        onClick={() => onEditWaypoint(sr.name, wi, wp)}
                      >
                        <span style={{ fontSize: 9, color: 'rgba(34, 211, 238, 0.55)', flexShrink: 0, fontFamily: 'Consolas, monospace' }}>{wi + 1}</span>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(34,211,238,0.3)', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontSize: 11, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.03em', fontFamily: 'Consolas, monospace' }}>
                          [{wp[0].toFixed(2)}, {wp[1].toFixed(2)}]
                        </span>
                        <span style={{ fontSize: 8, color: 'rgba(34, 211, 238, 0.55)', letterSpacing: '0.04em' }}>关键点</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )
        })}
        {!routeList.length && <div style={{ fontSize: 13, color: 'rgba(34, 211, 238, 0.55)', textAlign: 'center', padding: 32, fontStyle: 'italic', letterSpacing: '0.04em' }}>该星区下暂无航道</div>}
      </div>
      <div style={{ padding: '10px 12px', borderTop: `1px solid ${B}`, flexShrink: 0, display: 'flex', gap: 5 }}>
        <button onClick={handleNewRoute} style={btnSm('rgba(34,211,238,0.6)')}>+ 新建航道</button>
        <button onClick={handleUndoRoute} disabled={selectedRouteIdx === null || !routeList[selectedRouteIdx]?.vertices.length} style={btnSm('#fbbf24', selectedRouteIdx === null || !routeList[selectedRouteIdx]?.vertices.length)}>↩ 撤销上一点</button>
        <button onClick={handleDeleteRoute} disabled={selectedRouteIdx === null} style={btnSm('#f87171', selectedRouteIdx === null)}>✕ 删除选中</button>
      </div>
    </div>
  )
}
