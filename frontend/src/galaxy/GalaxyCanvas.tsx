import { Suspense, memo, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom, SMAA, Noise } from '@react-three/postprocessing'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import SkySphere, { StarField, BrightStars } from './SkySphere'
import GalaxyCore from './GalaxyCore'
import SpiralArms from './SpiralArms'
import StarRegions from './StarRegions'
import DistrictOverlay from './DistrictOverlay'
import RouteOverlay from './RouteOverlay'
import WorldLayer from './WorldLayer'
import { STAR_REGIONS, type StarRegion } from '../data/starRegions'
import CameraController from './CameraController'
import ReturnButton from './ReturnButton'
import MapToolbar from './MapToolbar'
import HangquSidebar from './HangquSidebar'
import RegionInfoPanel from './RegionInfoPanel'
import { setOrbitControls } from './orbitControls'

/** 银河主画布（memo 防止父组件重渲染时 Canvas 重置） */
const GalaxyCanvas = memo(function GalaxyCanvas({ topDown = false, onExitTopDown }: { topDown?: boolean; onExitTopDown?: () => void }) {
  const [showRegions, setShowRegions] = useState(true)
  const [showDistricts, setShowDistricts] = useState(false)
  const [showRoutes, setShowRoutes] = useState(false)
  const [districtFilter, setDistrictFilter] = useState<string[]>([])
  const [routeFilter, setRouteFilter] = useState<string[]>([])
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null)
  const [regionData, setRegionData] = useState<StarRegion | null>(null)
  const [closingRegion, setClosingRegion] = useState(false)
  const [expandedStat, setExpandedStat] = useState<string | null>(null)

  // 图层菜单用的星区列表：以数据库为准，静态表 STAR_REGIONS 只作首帧兜底，
  // 这样在编辑器里重命名星区后菜单能立刻跟上
  const [regions, setRegions] = useState<{ id: string; name: string }[]>(
    () => STAR_REGIONS.map(r => ({ id: r.id, name: r.name })),
  )
  useEffect(() => {
    let cancelled = false
    fetch('/api/regions').then(r => r.json()).then(j => {
      if (cancelled || j.code !== 200 || !Array.isArray(j.data) || j.data.length === 0) return
      setRegions(j.data.map((d: { region_id: string; name: string }) => ({ id: d.region_id, name: d.name })))
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  // 点击星区时从 API 加载结构化数据
  useEffect(() => {
    if (!selectedRegion) { setRegionData(null); return }
    fetch(`/api/regions/${selectedRegion}`).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        const d = j.data
        // 从 starRegions 取顶点/颜色等渲染数据
        const ref = STAR_REGIONS.find(r => r.id === selectedRegion)
        setRegionData({
          id: d.region_id,
          name: d.name,
          subtitle: d.subtitle || '',
          description: d.description || (ref?.description || ''),
          stats: d.stats || ref?.stats || [],
          sections: d.sections || ref?.sections || [],
          edgeColor: ref?.edgeColor || '#22d3ee',
          color: ref?.color || '#06b6d4',
          opacity: ref?.opacity || 0.16,
          controlPoints: ref?.controlPoints || [],
        } as StarRegion)
      }
    }).catch(e => { console.error('Region API:', e)
      // fallback
      const ref = STAR_REGIONS.find(r => r.id === selectedRegion)
      if (ref) setRegionData(ref)
    })
  }, [selectedRegion])

  const handleCloseRegion = () => {
    if (closingRegion) return
    setClosingRegion(true)
    setExpandedStat(null)
    setTimeout(() => {
      setSelectedRegion(null)
      setClosingRegion(false)
    }, 320)
  }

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
          camera={{ position: [0, 8, 13], fov: 45 }}
          // 后处理走离屏缓冲，canvas 自身的 antialias 不作用于最终画面；抗锯齿交给 EffectComposer
          gl={{ antialias: false, alpha: false }}
          // 限制设备像素比：高分屏（150%/200% 缩放）下避免像素量成倍膨胀
          dpr={[1, 2]}
        >
          {/* 点击空白处关闭星区面板 */}
          {selectedRegion && (
            <mesh position={[0, -0.3, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={handleCloseRegion}>
              <planeGeometry args={[25, 25]} />
              <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
            </mesh>
          )}

          {/* 背景天空球 */}
          <SkySphere />
          <StarField />
          <BrightStars />

          {/* 银河核心 */}
          <GalaxyCore />

          {/* 旋臂 + 臂间星盘 */}
          <SpiralArms />

          {/* 星区边界（悬浮淡蓝填充 + 发光白蓝描边） */}
          <StarRegions visible={showRegions} selectedRegionId={selectedRegion} onRegionClick={(id) => {
            if (selectedRegion && selectedRegion !== id) {
              handleCloseRegion()
              setTimeout(() => setSelectedRegion(id), 320)
            } else if (!selectedRegion) {
              setSelectedRegion(id)
            }
          }}>
            {/* 航区/航道图层 —— 共享星区的旋转组 */}
            <DistrictOverlay visible={showDistricts} filterRegions={districtFilter} />
            <RouteOverlay visible={showRoutes} filterRegions={routeFilter} />
            <WorldLayer visible={showDistricts || showRoutes} />
          </StarRegions>

          {/* 摄像头过渡 */}
          <CameraController topDown={topDown} />

          {/* 后处理辉光（阈值调高，避免银心糊成一片）
              multisampling=0：点精灵云不需要 MSAA，关掉默认的 8× 多重采样；
              抗锯齿改由下方 SMAA 单 pass 完成，边缘（星区多边形）仍然平滑 */}
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.9}
              luminanceThreshold={0.3}
              luminanceSmoothing={0.6}
              mipmapBlur
              radius={0.5}
            />
            {/* 替代 canvas MSAA 的轻量抗锯齿：一次全屏 pass，星区边界不发毛 */}
            <SMAA />
            {/* 极低强度胶片颗粒：打散大面渐变的色带，消解「数码感」。
                premultiply 让噪声随输入亮度缩放——黑色深空保持纯黑，不会被噪点提亮灰雾。
                放在 SMAA 之后，颗粒才不会被抗锯齿抹平。 */}
            <Noise premultiply opacity={0.06} />
          </EffectComposer>

          <OrbitControls
            ref={(ref: any) => { setOrbitControls(ref) }}
            enablePan={false}
            enableZoom={true}
            minDistance={3}
            maxDistance={40}
            autoRotate
            autoRotateSpeed={0.08}
            maxPolarAngle={Math.PI}
            minPolarAngle={0}
          />
        </Canvas>
      </Suspense>

      {/* 星区信息浮层 */}
      {selectedRegion && (() => {
        const region = regionData || STAR_REGIONS.find(r => r.id === selectedRegion)
        if (!region) return null
        return (
          <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center" style={{ paddingTop: '4vh' }}>
            <RegionInfoPanel region={region} onClose={handleCloseRegion} closing={closingRegion} expandedStat={expandedStat} onToggleStat={setExpandedStat} sidebarOpen={expandedStat === '航区' || expandedStat === '航道'} />
            {(expandedStat === '航区' || expandedStat === '航道') && <HangquSidebar title={expandedStat!} onClose={() => setExpandedStat(null)} />}
          </div>
        )
      })()}

      {/* 右下角地图工具栏 */}
      <MapToolbar
        regions={regions}
        showRegions={showRegions}
        onToggleRegions={() => setShowRegions((v) => !v)}
        showDistricts={showDistricts}
        onToggleDistricts={() => setShowDistricts(v => !v)}
        districtFilter={districtFilter}
        onToggleDistrictRegion={(id) => {
          setShowDistricts(true)
          setDistrictFilter(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
          )
        }}
        showRoutes={showRoutes}
        onToggleRoutes={() => setShowRoutes(v => !v)}
        routeFilter={routeFilter}
        onToggleRouteRegion={(id) => {
          setShowRoutes(true)
          setRouteFilter(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
          )
        }}
      />

      {/* 俯视返回按钮 */}
      {topDown && <ReturnButton onClick={onExitTopDown} />}
    </div>
  )
})

export default GalaxyCanvas
