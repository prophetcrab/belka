import { Suspense, memo, useRef, useState, useEffect, type ComponentRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, SMAA, ToneMapping } from '@react-three/postprocessing'
import type * as THREE from 'three'
import { MAX_DPR, resolutionLimit } from './resolution'
import SkySphere from './SkySphere'
import GalaxyDisk from './GalaxyDisk'
import StarRegions from './StarRegions'
import type { StarRegion } from '../types/map'
import { useMapLayers } from './mapLayers'
import NavigationOverlay, { NationOverlay } from './NavigationOverlay'
import DistrictHologram from './wangting/DistrictHologram'
import DistrictReadout from './wangting/DistrictReadout'
import { useDistrictShells } from './wangting/useDistrictShells'
import WorldLayer from './WorldLayer'
import CameraController from './CameraController'
import ScreenEdges, { useHeadingScale } from './ScreenEdges'
import ReturnButton from './ReturnButton'
import MapToolbar from './MapToolbar'
import HangquSidebar from './HangquSidebar'
import RegionInfoPanel from './RegionInfoPanel'
import GlassPanels, { type GlassAnchors } from '../components/GlassPanels'

function AdaptiveEffects({ limit, onChange, sidebar, detail }: GlassAnchors & {
  limit: number
  onChange: (limit: number) => void
}) {
  const composer = useRef<ComponentRef<typeof EffectComposer>>(null)
  const sample = useRef({ frames: 0, elapsed: 0, dpr: 0 })
  useFrame(({ viewport, size }, delta) => {
    const stats = sample.current
    if (stats.dpr !== viewport.dpr) {
      // 仅 DPR 改变时 CSS 尺寸不变，显式同步后处理的离屏缓冲。
      if (stats.dpr) composer.current?.setSize(size.width, size.height)
      stats.dpr = viewport.dpr
    }
    if (document.hidden || delta > 1) {
      stats.frames = stats.elapsed = 0
      return
    }
    stats.frames++
    stats.elapsed += delta
    if (stats.elapsed < 2 || stats.frames < 12) return
    const fps = stats.frames / stats.elapsed
    // 降档要及时，恢复时多观察两秒，避免来回切换渲染缓冲区。
    if (fps > 54 && stats.elapsed < 4) return
    const next = resolutionLimit(limit, viewport.dpr, Math.min(size.width, size.height), fps)
    if (next !== limit) onChange(next)
    stats.frames = stats.elapsed = 0
  })
  return (
    <EffectComposer ref={composer} multisampling={0}>
      <Bloom intensity={0.62} luminanceThreshold={0.92} luminanceSmoothing={0.28} mipmapBlur radius={0.55} />
      <ToneMapping />
      <GlassPanels sidebar={sidebar} detail={detail} />
      <SMAA />
    </EffectComposer>
  )
}

function RotatingDisk({ children, paused }: { children: React.ReactNode; paused: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const reduceMotion = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useFrame((_, delta) => {
    if (!paused && !reduceMotion.current && ref.current) ref.current.rotation.y += 0.027 * Math.min(0.1, delta)
  })
  return <group ref={ref}>{children}</group>
}

/** 银河主画布（memo 防止父组件重渲染时 Canvas 重置） */
const GalaxyCanvas = memo(function GalaxyCanvas({ topDown = false, onExitTopDown, sidebar, detail, panelOpen, regions }: GlassAnchors & {
  regions: StarRegion[]
  panelOpen: boolean
  topDown?: boolean
  onExitTopDown?: () => void
}) {
  const [pixelLimit, setPixelLimit] = useState(MAX_DPR)
  const { ticks, onHeading } = useHeadingScale()
  const map = useMapLayers()
  const { layers, filters } = map
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null)
  const [closingRegion, setClosingRegion] = useState(false)
  const [expandedStat, setExpandedStat] = useState<string | null>(null)

  const region = regions.find(r => r.id === selectedRegion)
  const { models, visibleIds } = useDistrictShells(regions, layers.district, filters.district)
  const readout = useRef<HTMLDivElement>(null)
  const next = useRef<string | null>(null)

  const handleCloseRegion = (nextId: string | null = null) => {
    next.current = nextId
    setClosingRegion(true)
    setExpandedStat(null)
  }
  const selectRegion = (id: string) => {
    if (!region) setSelectedRegion(id)
    else if (region.id !== id) handleCloseRegion(id)
  }
  useEffect(() => {
    if (!closingRegion) return
    const timer = window.setTimeout(() => {
      setSelectedRegion(next.current)
      setClosingRegion(false)
    }, 320)
    return () => clearTimeout(timer)
  }, [closingRegion])

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (region) handleCloseRegion()
      else if (topDown) onExitTopDown?.()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [region, topDown, onExitTopDown])

  return (
    <div className="absolute inset-0">
      <Suspense
        fallback={
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <div className="w-8 h-8 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" />
          </div>
        }
      >
        <Canvas
          camera={{ position: [0, 10.8, 15.6], fov: 45 }}
          // 后处理走离屏缓冲，canvas 自身的 antialias 不作用于最终画面；抗锯齿交给 EffectComposer
          gl={{ antialias: false, alpha: false }}
          // 限制设备像素比：高分屏（150%/200% 缩放）下避免像素量成倍膨胀
          dpr={[Math.min(1, pixelLimit), pixelLimit]}
          onPointerMissed={() => { if (region) handleCloseRegion() }}
        >
          {/* 背景天空球 */}
          <SkySphere />

          <RotatingDisk paused={topDown || !!region}>
            <GalaxyDisk light={region ? 0.44 : layers.route ? 0.72 : layers.district ? 0.88 : 1} />
            {layers.nation && <NationOverlay />}
            {layers.region && (
              <StarRegions regions={regions} volumeIds={visibleIds}
                selectedRegionId={selectedRegion} onRegionClick={selectRegion} />
            )}
            {regions.map(r => {
              const model = models.get(r.id)
              return model && <DistrictHologram key={r.id} geometry={model.geometry}
                name={r.name} readout={readout} interactive={!region && !panelOpen}
                visible={visibleIds.has(r.id)} tint={r.id === 'wangting' ? undefined : r.edgeColor}
                onSelect={layers.region ? () => selectRegion(r.id) : undefined} />
            })}
            {layers.district && <NavigationOverlay kind="district" filter={filters.district} />}
            {layers.route && <NavigationOverlay kind="route" filter={filters.route} />}
            {layers.world && (
              <WorldLayer districtFilter={layers.district ? filters.district : undefined}
                routeFilter={layers.route ? filters.route : undefined} />
            )}
          </RotatingDisk>

          {/* 摄像头过渡 */}
          <CameraController topDown={topDown} onHeading={onHeading} />

          <AdaptiveEffects limit={pixelLimit} onChange={setPixelLimit} sidebar={sidebar} detail={detail} />
        </Canvas>
      </Suspense>

      <DistrictReadout ref={readout} />
      <ScreenEdges ticks={ticks} compact={panelOpen || topDown || !!region}>
        {!panelOpen && (
          <MapToolbar regions={regions} map={map} onHideRegions={() => { if (region) handleCloseRegion() }} />
        )}
      </ScreenEdges>

      {/* 星区信息浮层 */}
      {region && (
        <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center pt-[4vh]">
          <RegionInfoPanel key={region.id} region={region} onClose={() => handleCloseRegion()} closing={closingRegion}
            expandedStat={expandedStat} onToggleStat={setExpandedStat}
            sidebarOpen={expandedStat === '航区' || expandedStat === '航道'} />
          {(expandedStat === '航区' || expandedStat === '航道') && (
            <HangquSidebar title={expandedStat} region={region} onClose={() => setExpandedStat(null)} />
          )}
        </div>
      )}

      {/* 俯视返回按钮 */}
      {topDown && <ReturnButton onClick={onExitTopDown} />}
    </div>
  )
})

export default GalaxyCanvas
