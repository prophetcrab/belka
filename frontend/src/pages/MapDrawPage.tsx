import { useState, Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { OrbitControls } from '@react-three/drei'
import GalaxyCore from '../galaxy/GalaxyCore'
import SpiralArms from '../galaxy/SpiralArms'

// ============================================================
// 类型
// ============================================================
interface Nation {
  id: number
  name: string
  color: string
  x: number
  z: number
  radius: number
}

// ============================================================
// 银河俯视场景
// ============================================================
function TopDownGalaxy({ spaceHeld }: { spaceHeld: boolean }) {
  return (
    <>
      <color attach="background" args={['#020818']} />
      <ambientLight intensity={0.03} />
      <GalaxyCore rotate={false} />
      <SpiralArms rotate={false} />
      <EffectComposer>
        <Bloom intensity={1.2} luminanceThreshold={0.1} luminanceSmoothing={0.9} mipmapBlur radius={0.5} />
      </EffectComposer>
      <OrbitControls
        enableRotate={false}
        enableZoom={true}
        enablePan={spaceHeld}
        mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 0 }}
        minZoom={10}
        maxZoom={40}
        zoomSpeed={0.8}
        panSpeed={0.8}
      />
    </>
  )
}

// ============================================================
// 3D 玻璃面板
// ============================================================
function GlassPanel({
  side,
  children,
}: {
  side: 'left' | 'right'
  children: React.ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  const isLeft = side === 'left'

  return (
    <div
      className="absolute top-8 z-10"
      style={{
        [isLeft ? 'left' : 'right']: 50,
        width: 340,
        height: '78%',
        perspective: '2000px',
        perspectiveOrigin: isLeft ? '20% 10%' : '80% 10%',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: hovered
            ? `rotateY(${isLeft ? '10deg' : '-10deg'}) rotateX(3deg) scale(1.01)`
            : `rotateY(${isLeft ? '14deg' : '-14deg'}) rotateX(5deg) scale(1)`,
          transition: 'transform 0.5s ease',
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          style={{
            position: 'absolute', inset: -6, borderRadius: 22,
            background: hovered ? 'rgba(6,182,212,0.14)' : 'rgba(6,182,212,0.04)',
            filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease',
          }}
        />

        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            width: '100%', height: '100%', borderRadius: 16, position: 'relative',
            border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
            background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
            backdropFilter: 'blur(8px)',
            boxShadow: hovered
              ? '0 0 80px -20px rgba(6,182,212,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.2)'
              : '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.12)',
            transition: 'all 0.5s ease',
            overflow: 'hidden',
          }}
        >
          <div style={{
            position: 'absolute', top: 0, left: '8%', right: '8%', height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)',
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none',
            border: '1.5px solid rgba(6,182,212,0.8)',
            boxShadow: '0 0 20px -4px rgba(6,182,212,0.6), 0 0 40px -10px rgba(6,182,212,0.3), inset 0 0 24px -10px rgba(6,182,212,0.4)',
          }} />
          <div style={{
            position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.45)',
            boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
          }} />
          <div style={{
            position: 'absolute', inset: 10, borderRadius: 10,
            background: 'rgba(0,20,28,0.75)',
            border: '1px solid rgba(6,182,212,0.2)',
            boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
          }} />

          {/* 内容区 */}
          <div className="relative z-10 h-full overflow-y-auto" style={{ padding: 14 }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// 地图绘制页
// ============================================================
export default function MapDrawPage() {
  const [tool, setTool] = useState<'nation' | null>(null)
  const [brushSize, setBrushSize] = useState(1.5)
  const [brushMode, setBrushMode] = useState<'draw' | 'erase'>('draw')
  const [brushColor, setBrushColor] = useState('#f59e0b')
  const [nations] = useState<Nation[]>([])
  const [spaceHeld, setSpaceHeld] = useState(false)

  // 空格键追踪
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); setSpaceHeld(true) }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') { setSpaceHeld(false) }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  return (
    <div className="w-full h-full bg-black relative">
      <Suspense
        fallback={
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <div className="w-8 h-8 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" />
          </div>
        }
      >
        <Canvas camera={{ position: [0, 20, 0.5], fov: 35 }} gl={{ antialias: true, alpha: false }}>
          <TopDownGalaxy spaceHeld={spaceHeld} />
        </Canvas>
      </Suspense>

      {/* ====== 左侧工具栏 ====== */}
      <GlassPanel side="left">
        {/* 国家工具卡片 */}
        <div
          className="rounded-xl overflow-hidden transition-all duration-300"
          style={{
            border: '1px solid rgba(6,182,212,0.22)',
            background: 'rgba(2,10,16,0.4)',
            boxShadow: '0 0 40px -20px rgba(6,182,212,0.12)',
          }}
        >
          {/* 卡片头部 */}
          <div
            onClick={() => setTool(tool === 'nation' ? null : 'nation')}
            className="flex items-center justify-between px-5 py-4 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full flex-shrink-0"
                style={{
                  background: '#22d3ee',
                  boxShadow: '0 0 10px #22d3ee, 0 0 20px rgba(34,211,238,0.4)',
                }}
              />
              <span className="text-base tracking-wider" style={{ color: 'rgba(255,255,255,0.8)' }}>
                国家
              </span>
            </div>
            <span className="text-xs transition-transform duration-300"
              style={{
                color: 'rgba(6,182,212,0.45)',
                transform: tool === 'nation' ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              ▾
            </span>
          </div>

          {/* 卡片展开内容 */}
          <div
            className="overflow-hidden transition-all duration-300"
            style={{
              maxHeight: tool === 'nation' ? 260 : 0,
              opacity: tool === 'nation' ? 1 : 0,
            }}
          >
            <div className="px-5 pb-5 space-y-5"
              style={{ borderTop: '1px solid rgba(6,182,212,0.08)' }}
            >
              {/* 绘制 / 消除 切换 */}
              <div className="mt-4 px-3 py-3 rounded-lg"
                style={{ background: 'rgba(6,182,212,0.03)', border: '1px solid rgba(6,182,212,0.06)' }}>
                <span className="text-xs tracking-[0.15em] font-mono block mb-2.5"
                  style={{ color: 'rgba(255,255,255,0.35)' }}>
                  模式 MODE
                </span>
                <div className="flex rounded-lg overflow-hidden"
                  style={{ border: '1px solid rgba(6,182,212,0.18)' }}>
                  {([
                    ['draw', '绘制'],
                    ['erase', '消除'],
                  ] as const).map(([val, label]) => (
                    <button
                      key={val}
                      onClick={() => setBrushMode(val)}
                      className="flex-1 py-2 text-sm tracking-wider transition-all cursor-pointer"
                      style={{
                        background: brushMode === val ? 'rgba(6,182,212,0.22)' : 'transparent',
                        color: brushMode === val ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.25)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 笔刷大小 */}
              <div className="px-3 py-3 rounded-lg"
                style={{ background: 'rgba(6,182,212,0.03)', border: '1px solid rgba(6,182,212,0.06)' }}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs tracking-[0.15em] font-mono" style={{ color: 'rgba(255,255,255,0.35)' }}>
                    笔刷 BRUSH
                  </span>
                  <span className="text-sm font-mono font-bold" style={{ color: 'rgba(6,182,212,0.75)' }}>
                    {brushSize.toFixed(1)}
                  </span>
                </div>
                <input type="range" min={0.5} max={4.0} step={0.1} value={brushSize}
                  onChange={(e) => setBrushSize(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                  style={{
                    appearance: 'none', height: 5, borderRadius: 3, outline: 'none',
                    background: `linear-gradient(90deg, rgba(6,182,212,0.55) ${((brushSize - 0.5) / 3.5) * 100}%, rgba(6,182,212,0.12) ${((brushSize - 0.5) / 3.5) * 100}%)`,
                  }}
                />
              </div>

              {/* 颜色选择 */}
              <div className="px-3 py-3 rounded-lg"
                style={{ background: 'rgba(6,182,212,0.03)', border: '1px solid rgba(6,182,212,0.06)' }}>
                <span className="text-xs tracking-[0.15em] font-mono block mb-2.5"
                  style={{ color: 'rgba(255,255,255,0.35)' }}>
                  颜色 COLOR
                </span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {[
                    '#22d3ee', '#3b82f6', '#10b981', '#eab308', '#ef4444', '#ec4899', '#ffffff',
                  ].map((c) => (
                    <button key={c} onClick={() => setBrushColor(c)}
                      className="rounded-full transition-all cursor-pointer flex-shrink-0"
                      style={{
                        width: 26, height: 26, background: c,
                        outline: brushColor === c ? '2px solid white' : '2px solid transparent',
                        outlineOffset: 2,
                        boxShadow: brushColor === c ? `0 0 12px ${c}99` : 'none',
                      }}
                    />
                  ))}
                  {/* 自定义取色器 */}
                  <div className="relative w-[26px] h-[26px] cursor-pointer rounded-full overflow-hidden border border-white/15"
                    title="自定义颜色">
                    <div className="w-full h-full" style={{ background: brushColor }} />
                    <input type="color" value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </GlassPanel>

      {/* ====== 右侧国家列表 ====== */}
      <GlassPanel side="right">
        <h3
          className="text-xs tracking-[0.2em] font-mono mb-4"
          style={{ color: 'rgba(6,182,212,0.55)' }}
        >
          国家列表
        </h3>

        {nations.length === 0 ? (
          <div
            className="text-[10px] tracking-wider mt-8 text-center"
            style={{ color: 'rgba(6,182,212,0.15)' }}
          >
            暂无国家，选择左侧工具后在星图上绘制
          </div>
        ) : (
          <div className="space-y-2">
            {nations.map((n) => (
              <div
                key={n.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded"
                style={{ background: 'rgba(6,182,212,0.04)', border: '1px solid rgba(6,182,212,0.08)' }}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: n.color }} />
                <span className="text-xs flex-1" style={{ color: 'rgba(6,182,212,0.5)' }}>
                  {n.name}
                </span>
                <span className="text-[10px] font-mono" style={{ color: 'rgba(6,182,212,0.2)' }}>
                  r{n.radius}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  )
}
