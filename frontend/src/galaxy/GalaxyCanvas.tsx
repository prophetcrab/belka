import { Suspense, memo, useState, useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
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

/** OrbitControls 实例引用（模块级，供 CameraController 访问） */
let orbitControls: any = null

/** 摄像头过渡控制器（必须在 Canvas 内部使用 hooks） */
function CameraController({ topDown }: { topDown: boolean }) {
  const camera = useThree((s) => s.camera)
  const topTarget = useMemo(() => new THREE.Vector3(0, 20, 0.5), [])
  const defaultTarget = useMemo(() => new THREE.Vector3(0, 8, 13), [])
  const prevTopDown = useRef(topDown)
  const transitioning = useRef(false)

  // 检测 topDown 变化，启动过渡
  if (prevTopDown.current !== topDown) {
    prevTopDown.current = topDown
    transitioning.current = true
  }

  useFrame(() => {
    if (!orbitControls || !transitioning.current) return

    const target = topDown ? topTarget : defaultTarget
    const targetSpeed = topDown ? 0.02 : 0.08

    camera.position.lerp(target, 0.04)
    orbitControls.autoRotateSpeed = THREE.MathUtils.lerp(
      orbitControls.autoRotateSpeed, targetSpeed, 0.04,
    )
    if (camera.position.distanceTo(target) < 0.1) {
      camera.position.copy(target)
      orbitControls.autoRotateSpeed = targetSpeed
      transitioning.current = false
    }
  })

  return null
}

/** 返回按钮（玻璃面板风格） */
function ReturnButton({ onClick }: { onClick?: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="absolute top-5 left-5 z-20 cursor-pointer"
      style={{
        background: 'none', border: 'none', padding: 0,
        fontFamily: 'monospace',
      }}
    >
      {/* 外发光 */}
      <div style={{
        position: 'absolute', inset: -3, borderRadius: 14,
        background: hovered ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.04)',
        filter: 'blur(8px)', pointerEvents: 'none',
        transition: 'all 0.4s ease',
      }} />

      <div style={{
        position: 'relative',
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 20px 10px 14px',
        borderRadius: 11,
        background: hovered
          ? 'rgba(0,22,34,0.45)'
          : 'rgba(0,16,26,0.32)',
        backdropFilter: 'blur(10px)',
        border: hovered
          ? '1px solid rgba(6,182,212,0.45)'
          : '1px solid rgba(6,182,212,0.22)',
        boxShadow: hovered
          ? '0 0 30px -8px rgba(6,182,212,0.3), 0 0 50px -12px rgba(6,182,212,0.15), 0 8px 20px -6px rgba(0,0,0,0.5)'
          : '0 4px 12px -4px rgba(0,0,0,0.4)',
        transform: hovered ? 'translateY(-2px) scale(1.02)' : 'none',
        transition: 'all 0.4s ease',
        overflow: 'hidden',
      }}>
        {/* 内描边 */}
        <div style={{
          position: 'absolute', inset: 3, borderRadius: 9, pointerEvents: 'none',
          border: '1px solid rgba(6,182,212,0.35)',
          opacity: hovered ? 0.7 : 0.35,
          transition: 'opacity 0.4s ease',
        }} />

        {/* 顶部反光 */}
        <div style={{
          position: 'absolute', top: 0, left: '15%', right: '15%', height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.3), transparent)',
          pointerEvents: 'none',
        }} />

        {/* 箭头图标 */}
        <span style={{
          fontSize: 16, lineHeight: 1,
          color: hovered ? '#a5f3fc' : 'rgba(34,211,238,0.6)',
          textShadow: hovered
            ? '0 0 10px rgba(6,182,212,0.4)'
            : 'none',
          transform: hovered ? 'translateX(-2px)' : 'none',
          transition: 'all 0.4s ease',
        }}>
          ◂
        </span>

        {/* 文字 */}
        <span style={{
          fontSize: 14, letterSpacing: '0.1em', fontWeight: 500,
          color: hovered ? '#e8f4ff' : 'rgba(180,215,235,0.7)',
          textShadow: hovered
            ? '0 0 12px rgba(6,182,212,0.3)'
            : 'none',
          transition: 'all 0.4s ease',
        }}>
          返回
        </span>
      </div>
    </button>
  )
}

/** 数据卡片 */
function StatCell({ label, value, active, onClick }: { label: string; value: string; active?: boolean; onClick?: () => void }) {
  const [h, setH] = useState(false)
  const isActive = active || (h && onClick)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      onClick={onClick}
      style={{
        borderRadius: 8, padding: '8px 10px',
        cursor: onClick ? 'pointer' : 'default',
        background: isActive ? 'rgba(6,182,212,0.16)' : h ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.04)',
        border: isActive ? '1px solid rgba(6,182,212,0.5)' : h ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: isActive ? '0 0 16px -4px rgba(6,182,212,0.35), 0 0 28px -10px rgba(6,182,212,0.15)' : h ? '0 0 14px -4px rgba(6,182,212,0.25), 0 0 24px -8px rgba(6,182,212,0.1)' : 'none',
        transform: isActive ? 'translateY(-3px) scale(1.04)' : h ? 'translateY(-3px) scale(1.04)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 3 }}>
        {label}
      </div>
      <div style={{
        fontSize: 17, fontWeight: 500, letterSpacing: '0.04em',
        color: isActive ? '#e8f4ff' : h ? '#e8f4ff' : 'rgba(220,240,255,0.9)',
        textShadow: isActive ? '0 0 8px rgba(6,182,212,0.3)' : h ? '0 0 8px rgba(6,182,212,0.2)' : 'none',
        transition: 'all 0.3s ease',
      }}>
        {value}
      </div>
    </div>
  )
}

/** 骑士团行 */
function KnightRow({ name, note }: { name: string; note?: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 6, padding: '8px 10px', cursor: 'default',
        display: 'flex', alignItems: 'center', gap: 10,
        background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
        border: h ? '1px solid rgba(6,182,212,0.3)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: h ? '0 0 10px -3px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(3px)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: '#22d3ee',
        boxShadow: h ? '0 0 8px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.3s ease',
      }} />
      <span style={{
        fontSize: 15, fontWeight: 500, letterSpacing: '0.04em',
        color: h ? '#e8f4ff' : 'rgba(220,240,255,0.9)',
        transition: 'all 0.3s ease',
      }}>
        {name}
      </span>
      {note && (
        <span style={{
          fontSize: 12, letterSpacing: '0.03em',
          color: 'rgba(6, 182, 212, 0.66)',
        }}>
          {note}
        </span>
      )}
    </div>
  )
}

/** 人口子卡片 */
function PopSubCell({ label, value }: { label: string; value: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 6, padding: '6px 8px', cursor: 'default',
        background: h ? 'rgba(103,232,249,0.14)' : 'rgba(103,232,249,0.05)',
        border: h ? '1px solid rgba(103,232,249,0.35)' : '1px solid rgba(103,232,249,0.12)',
        boxShadow: h ? '0 0 10px -3px rgba(103,232,249,0.2)' : 'none',
        transform: h ? 'translateY(-2px) scale(1.03)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{ fontSize: 12, color: 'rgba(103, 232, 249, 0.66)', letterSpacing: '0.04em', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 17, fontWeight: 500, color: 'rgba(200,245,255,0.9)', letterSpacing: '0.03em' }}>
        {value}
      </div>
    </div>
  )
}

/** 分区卡片 */
function SectionCard({ title, body, items }: { title: string; body: string; items?: string[] }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 10, padding: 14, marginBottom: 12,
        background: h
          ? 'rgba(6,18,28,0.45)'
          : 'rgba(4,14,22,0.3)',
        border: h ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.12)',
        boxShadow: h
          ? '0 0 16px -6px rgba(6,182,212,0.22), 0 0 30px -10px rgba(6,182,212,0.1)'
          : 'none',
        transform: h ? 'translateY(-2px) scale(1.01)' : 'none',
        transition: 'all 0.35s ease',
      }}
    >
      <h3 style={{
        fontSize: 16, fontWeight: 600, letterSpacing: '0.08em',
        color: h ? 'rgba(6,182,212,0.75)' : 'rgba(6,182,212,0.6)',
        marginBottom: 8, paddingLeft: 8,
        borderLeft: h ? '2px solid rgba(6,182,212,0.5)' : '2px solid rgba(6,182,212,0.25)',
        transition: 'all 0.35s ease',
      }}>
        {title}
      </h3>
      {items && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: body ? 8 : 0 }}>
          {items.map((item, i) => (
            <div key={i} style={{
              fontSize: 15, lineHeight: 1.7, letterSpacing: '0.03em',
              color: 'rgba(190, 215, 235, 0.88)',
              paddingLeft: 8,
            }}>
              {item}
            </div>
          ))}
        </div>
      )}
      {body ? (
        <div style={{
          fontSize: 15, lineHeight: 1.9, letterSpacing: '0.03em',
          color: 'rgba(190, 215, 235, 0.88)',
          whiteSpace: 'pre-line',
          paddingLeft: 8,
        }}>
          {body}
        </div>
      ) : null}
    </div>
  )
}

function HangquItem({ name, note }: { name: string; note: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 8, padding: '10px 14px', cursor: 'default',
        background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
        border: h ? '1px solid rgba(6,182,212,0.3)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: h ? '0 0 12px -4px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(3px)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{
        fontSize: 15, fontWeight: 500, letterSpacing: '0.04em',
        color: h ? '#e8f4ff' : 'rgba(220,240,255,0.85)',
        marginBottom: 2, transition: 'all 0.3s ease',
      }}>
        {name}
      </div>
      <div style={{ fontSize: 12, letterSpacing: '0.03em', color: 'rgba(6, 182, 212, 0.66)' }}>
        {note}
      </div>
    </div>
  )
}

/** 航区/航道 动态列表 */
function HangquList({ title }: { title: string }) {
  const [items, setItems] = useState<{ name: string; regionId: string }[]>([])

  useEffect(() => {
    const url = title === '航区' ? '/api/districts' : '/api/routes'
    fetch(url).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        const list: { name: string; regionId: string }[] = []
        for (const [regionId, regions] of Object.entries(j.data as Record<string, any[]>)) {
          for (const sr of regions) {
            list.push({ name: sr.name, regionId })
          }
        }
        setItems(list)
      }
    }).catch(() => setItems([]))
  }, [title])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map(item => (
        <HangquItem key={`${item.regionId}_${item.name}`} name={item.name} note={`所属星区: ${item.regionId}`} />
      ))}
    </div>
  )
}

/** 航区侧边栏 */
function HangquSidebar({ title, onClose }: { title: string; onClose: () => void }) {
  const [h, setH] = useState(false)
  return (
    <div
      className="pointer-events-auto flex-shrink-0"
      style={{
        width: 360, height: '78%', maxHeight: 720,
        perspective: '1600px', perspectiveOrigin: 'left center',
        animation: 'hangquIn 0.3s ease both',
        marginLeft: 12,
      }}
    >
      <style>{`
        @keyframes hangquIn {
          from { opacity: 0; transform: translateX(-40px) scale(0.94) rotateX(18deg) rotateY(-12deg); }
          to   { opacity: 1; transform: translateX(0) scale(1) rotateX(12deg) rotateY(-6deg); }
        }
      `}</style>
      <div
        onMouseEnter={() => setH(true)}
        onMouseLeave={() => setH(false)}
        style={{
          width: '100%', height: '100%',
          transform: h ? 'rotateX(6deg) rotateY(-4deg) scale(1.02)' : 'rotateX(12deg) rotateY(-6deg) scale(1)',
          transition: 'transform 0.5s ease',
          transformStyle: 'preserve-3d',
        }}
      >
        <div style={{
          position: 'absolute', inset: -5, borderRadius: 22,
          background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
          filter: 'blur(12px)', pointerEvents: 'none', transition: 'all 0.4s ease',
        }} />
        <div style={{
          width: '100%', height: '100%', borderRadius: 16, position: 'relative',
          border: h ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.22)',
          background: `
            radial-gradient(ellipse at 30% 20%, rgba(6,30,48,0.2) 0%, transparent 60%),
            rgba(2,10,18,0.78)
          `,
          backdropFilter: 'blur(24px)',
          boxShadow: h
            ? '0 0 60px -16px rgba(6,182,212,0.3), 0 16px 40px -12px rgba(0,0,0,0.55)'
            : '0 0 40px -16px rgba(6,182,212,0.15), 0 12px 30px -10px rgba(0,0,0,0.5)',
          transition: 'all 0.5s ease',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', inset: 3, borderRadius: 13, pointerEvents: 'none',
            border: '1.5px solid rgba(6,182,212,0.5)',
            boxShadow: '0 0 20px -6px rgba(6,182,212,0.3)',
          }} />
          <div style={{
            position: 'absolute', inset: 7, borderRadius: 11, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.3)',
          }} />
          <div style={{
            position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
            background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.35), transparent)',
            pointerEvents: 'none',
          }} />

          <button
            onClick={onClose}
            className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
            style={{
              background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
              color: 'rgba(6, 182, 212, 0.76)', fontSize: 14,
            }}
          >
            ✕
          </button>

          <div className="relative z-10 h-full overflow-y-auto" style={{ padding: '48px 24px 24px' }}>
            <h2 style={{
              fontSize: 24, fontWeight: 700, letterSpacing: '0.08em',
              color: '#e8f4ff', marginBottom: 20,
              textShadow: '0 0 16px rgba(6,182,212,0.25)',
            }}>
              {title}
            </h2>
            <HangquList title={title} />
          </div>
        </div>
      </div>
    </div>
  )
}

function ToolButton({ label, active, onClick }: { label: string; active: boolean; onClick?: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 12px', borderRadius: 6,
        border: h ? '1px solid rgba(6,182,212,0.4)' : '1px solid rgba(6,182,212,0.15)',
        background: active ? 'rgba(6,182,212,0.15)' : h ? 'rgba(6,182,212,0.08)' : 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)',
        color: active ? '#a5f3fc' : h ? 'rgba(200,240,255,0.7)' : 'rgba(180,210,230,0.4)',
        fontSize: 12, letterSpacing: '0.06em',
        cursor: 'pointer', transition: 'all 0.25s ease',
        boxShadow: h ? '0 0 12px -4px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(-2px)' : 'none',
      }}
    >
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: active ? '#22d3ee' : 'rgba(255,255,255,0.2)',
        boxShadow: active ? '0 0 6px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.25s ease',
      }} />
      {label}
    </button>
  )
}

function DistrictToggleBtn({ name, active, onClick }: { name: string; active: boolean; onClick: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '7px 12px', borderRadius: 0, cursor: 'pointer',
        fontSize: 12, letterSpacing: '0.05em', border: 'none',
        background: active ? 'rgba(6,182,212,0.12)' : h ? 'rgba(6,182,212,0.06)' : 'transparent',
        color: active ? '#a5f3fc' : h ? 'rgba(200,240,255,0.7)' : 'rgba(160,200,220,0.5)',
        transition: 'all 0.2s ease', width: '100%', textAlign: 'left',
      }}
    >
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: active ? '#22d3ee' : 'rgba(255,255,255,0.15)',
        boxShadow: active ? '0 0 6px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.2s ease',
      }} />
      {name}
    </button>
  )
}

/** 地图工具栏 */
function MapToolbar({ showRegions, onToggleRegions, showDistricts, onToggleDistricts, districtFilter, onToggleDistrictRegion, showRoutes, onToggleRoutes, routeFilter, onToggleRouteRegion }: {
  showRegions: boolean
  onToggleRegions: () => void
  showDistricts: boolean
  onToggleDistricts: () => void
  districtFilter: string[]
  onToggleDistrictRegion: (regionId: string) => void
  showRoutes: boolean
  onToggleRoutes: () => void
  routeFilter: string[]
  onToggleRouteRegion: (regionId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)

  const tools = [
    { id: 'nations', label: '国家', active: false },
    { id: 'regions', label: '星区', active: showRegions, onClick: onToggleRegions },
    { id: 'districts', label: '航区', active: showDistricts, onClick: onToggleDistricts },
    { id: 'routes', label: '航道', active: showRoutes, onClick: onToggleRoutes },
    { id: 'worlds', label: '世界', active: false },
  ]

  const regionNames: Record<string, string> = {
    wangting: '王庭星区', yinhang: '引航星区', shaowei: '哨卫星区',
    panshi: '磐石星区', yunxiao: '云霄星区', andong: '安东星区',
    bianjing: '边境星区', xuanwo: '漩涡星区',
  }

  return (
    <div className="absolute bottom-5 right-5 z-20" style={{ fontFamily: 'monospace' }}>
      {/* 航区子菜单 */}
      <div style={{
        position: 'absolute', bottom: 0, right: '100%',
        marginRight: 12,
        overflow: 'hidden',
        maxHeight: open && showDistricts ? 340 : 0,
        opacity: open && showDistricts ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        borderRadius: 10,
        border: open && showDistricts ? '1px solid rgba(234,179,8,0.25)' : '1px solid transparent',
        background: 'rgba(0,10,18,0.75)',
        backdropFilter: 'blur(14px)',
        boxShadow: open && showDistricts ? '0 0 30px -10px rgba(234,179,8,0.2)' : 'none',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 0,
          padding: open && showDistricts ? 6 : 0, minWidth: 150,
        }}>
          <div style={{
            fontSize: 10, letterSpacing: '0.1em', color: 'rgba(234, 179, 8, 0.76)',
            padding: '4px 10px 6px',
          }}>
            航区图层
          </div>
          {Object.entries(regionNames).map(([id, name]) => (
            <DistrictToggleBtn
              key={id}
              name={name}
              active={districtFilter.length === 0 || districtFilter.includes(id)}
              onClick={() => onToggleDistrictRegion(id)}
            />
          ))}
        </div>
      </div>

      {/* 航道子菜单 */}
      <div style={{
        position: 'absolute', bottom: 0, right: '100%',
        marginRight: 12,
        overflow: 'hidden',
        maxHeight: open && showRoutes ? 340 : 0,
        opacity: open && showRoutes ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        borderRadius: 10,
        border: open && showRoutes ? '1px solid rgba(34,211,238,0.25)' : '1px solid transparent',
        background: 'rgba(0,10,18,0.75)',
        backdropFilter: 'blur(14px)',
        boxShadow: open && showRoutes ? '0 0 30px -10px rgba(34,211,238,0.2)' : 'none',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 0,
          padding: open && showRoutes ? 6 : 0, minWidth: 150,
        }}>
          <div style={{
            fontSize: 10, letterSpacing: '0.1em', color: 'rgba(34, 211, 238, 0.76)',
            padding: '4px 10px 6px',
          }}>
            航道图层
          </div>
          {Object.entries(regionNames).map(([id, name]) => (
            <DistrictToggleBtn
              key={id}
              name={name}
              active={routeFilter.length === 0 || routeFilter.includes(id)}
              onClick={() => onToggleRouteRegion(id)}
            />
          ))}
        </div>
      </div>

      {/* 展开的工具栏 */}
      <div style={{
        overflow: 'hidden',
        maxHeight: open ? 240 : 0,
        opacity: open ? 1 : 0,
        transition: 'max-height 0.35s ease, opacity 0.3s ease',
        marginBottom: open ? 8 : 0,
        display: 'flex', flexDirection: 'column', gap: 4,
      }}>
        {tools.map(t => (
          <ToolButton key={t.id} label={t.label} active={t.active} onClick={t.onClick} />
        ))}
      </div>

      {/* 主按钮 */}
      <button
        onClick={() => setOpen(v => !v)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px', borderRadius: 8,
          border: hovered || open ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.2)',
          background: open
            ? 'rgba(6,182,212,0.12)'
            : hovered ? 'rgba(6,182,212,0.08)' : 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(10px)',
          color: open ? '#a5f3fc' : hovered ? 'rgba(200,240,255,0.8)' : 'rgba(180,210,230,0.5)',
          fontSize: 13, letterSpacing: '0.08em',
          cursor: 'pointer', transition: 'all 0.3s ease',
          boxShadow: hovered || open ? '0 0 16px -4px rgba(6,182,212,0.25)' : 'none',
          fontFamily: 'monospace',
        }}
      >
        <span style={{
          fontSize: 10,
          transform: open ? 'rotate(90deg)' : 'none',
          transition: 'transform 0.3s ease',
        }}>
          ▸
        </span>
        地图图层
      </button>
    </div>
  )
}

/** 星区信息浮层面板 */
function RegionInfoPanel({ region, onClose, closing: externalClosing, expandedStat, onToggleStat, sidebarOpen }: { region: StarRegion; onClose: () => void; closing?: boolean; expandedStat: string | null; onToggleStat: (label: string | null) => void; sidebarOpen?: boolean }) {
  const [hovered, setHovered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [contentKey, setContentKey] = useState(0)

  // region 切换时触发重新入场动画
  useEffect(() => {
    setContentKey(k => k + 1)
  }, [region.id])

  // 外部关闭信号
  useEffect(() => {
    if (externalClosing) setClosing(true)
  }, [externalClosing])

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 300)
  }

  return (
    <div
      className="pointer-events-auto"
      style={{
        width: 780, height: '78%', maxHeight: 720,
          perspective: '2000px', perspectiveOrigin: '50% 25%',
          animation: closing ? 'regionPanelOut 0.3s ease forwards' : 'regionPanelIn 0.3s ease both',
        }}
        key={contentKey}
      >
        <style>{`
          @keyframes regionPanelIn {
            from { opacity: 0; transform: translateY(50px) scale(0.94) rotateX(18deg)${sidebarOpen ? ' rotateY(12deg)' : ''}; }
            to   { opacity: 1; transform: translateY(0) scale(1) rotateX(12deg)${sidebarOpen ? ' rotateY(6deg)' : ''}; }
          }
          @keyframes regionPanelOut {
            from { opacity: 1; transform: translateY(0) scale(1) rotateX(12deg)${sidebarOpen ? ' rotateY(6deg)' : ''}; }
            to   { opacity: 0; transform: translateY(50px) scale(0.94) rotateX(18deg)${sidebarOpen ? ' rotateY(12deg)' : ''}; }
          }
        `}</style>
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            width: '100%', height: '100%',
            transform: hovered
              ? (sidebarOpen ? 'rotateX(6deg) rotateY(4deg) scale(1.02)' : 'rotateX(6deg) scale(1.02)')
              : (sidebarOpen ? 'rotateX(12deg) rotateY(6deg) scale(1)' : 'rotateX(12deg) scale(1)'),
            transition: 'transform 0.5s ease',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* 外发光 */}
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 22,
            background: hovered ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
            filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease',
          }} />

          {/* 玻璃面板 */}
          <div style={{
            width: '100%', height: '100%', borderRadius: 16, position: 'relative',
            border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
            background: `
              radial-gradient(ellipse at 30% 20%, rgba(6,30,48,0.25) 0%, transparent 60%),
              radial-gradient(ellipse at 70% 80%, rgba(4,20,36,0.18) 0%, transparent 50%),
              rgba(2,10,18,0.78)
            `,
            backdropFilter: 'blur(32px)',
            boxShadow: hovered
              ? '0 0 80px -20px rgba(6,182,212,0.3), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.18)'
              : '0 0 60px -20px rgba(6,182,212,0.18), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.1)',
            transition: 'all 0.5s ease',
            overflow: 'hidden',
          }}>
            {/* 内描边 */}
            <div style={{
              position: 'absolute', inset: 3, borderRadius: 13, pointerEvents: 'none',
              border: '1.5px solid rgba(6,182,212,0.5)',
              boxShadow: '0 0 20px -6px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'absolute', inset: 7, borderRadius: 11, pointerEvents: 'none',
              border: '1px solid rgba(6,182,212,0.3)',
            }} />

            {/* 顶部反光 */}
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.35), transparent)',
              pointerEvents: 'none',
            }} />

            {/* 关闭按钮 */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
              style={{
                background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
                color: 'rgba(6, 182, 212, 0.76)', fontSize: 14,
              }}
            >
              ✕
            </button>

            {/* 内容区 */}
            <div className="relative z-10 h-full overflow-y-auto" style={{ padding: '48px 24px 24px' }}>
              {/* 标题 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: region.edgeColor,
                    boxShadow: `0 0 10px ${region.edgeColor}80`,
                    flexShrink: 0,
                  }} />
                  <h2 style={{
                    fontSize: 30, fontWeight: 700, letterSpacing: '0.1em',
                    color: '#e8f4ff',
                    textShadow: '0 0 20px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.5)',
                  }}>
                    {region.name}
                  </h2>
                </div>
                {region.subtitle && (
                  <div style={{ fontSize: 15, letterSpacing: '0.06em', color: 'rgba(6, 182, 212, 0.76)', marginLeft: 20 }}>
                    {region.subtitle}
                  </div>
                )}
              </div>

              {/* 概述 */}
              {region.description && (
                <SectionCard title="概述" body={region.description} />
              )}

              {/* 数据网格 */}
              {region.stats && (
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8,
                  marginBottom: 18,
                }}>
                  {region.stats.map(s => (
                    <StatCell
                      key={s.label}
                      label={s.label}
                      value={s.value}
                      active={expandedStat === s.label}
                      onClick={(s as any).detail ? () => onToggleStat(expandedStat === s.label ? null : s.label) : undefined}
                    />
                  ))}
                </div>
              )}

              {/* 驻防骑士团详情展开 */}
              {expandedStat === '驻防骑士团' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(6,182,212,0.06)',
                  border: '1px solid rgba(6,182,212,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    驻防骑士团
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      '卡兰谷地的耀阳',
                      '荣光月桂',
                      '塔克什多尔的猎犬',
                      '不死勇士',
                      '寂静猎手',
                    ].map(name => (
                      <KnightRow key={name} name={name} />
                    ))}
                  </div>
                </div>
              )}

              {/* 内域世界详情展开 */}
              {expandedStat === '内域世界' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(6,182,212,0.06)',
                  border: '1px solid rgba(6,182,212,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    世界构成
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { label: '内域世界', value: '60,000 个' },
                      { label: '外域世界', value: '500,000 个' },
                      { label: '有人世界', value: '2 亿个' },
                    ].map(p => (
                      <PopSubCell key={p.label} label={p.label} value={p.value} />
                    ))}
                  </div>
                </div>
              )}

              {/* 人口详情展开 */}
              {expandedStat === '星区总人口' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(103,232,249,0.06)',
                  border: '1px solid rgba(103,232,249,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(103, 232, 249, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    星区人口构成
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { label: '内域世界', value: '~9×10¹⁵（9,000 万亿）' },
                      { label: '外域世界', value: '~1×10¹⁷（10 京）' },
                      { label: '有人世界', value: '~3×10¹⁷（30 京）' },
                    ].map(p => (
                      <PopSubCell key={p.label} label={p.label} value={p.value} />
                    ))}
                  </div>
                </div>
              )}

              {/* 分区 */}
              {region.sections?.map(s => (
                <SectionCard key={s.title} title={s.title} body={s.body} items={s.items} />
              ))}
            </div>
          </div>
        </div>
    </div>
  )
}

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
          gl={{ antialias: true, alpha: false }}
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

          {/* 后处理辉光（阈值调高，避免银心糊成一片） */}
          <EffectComposer>
            <Bloom
              intensity={1.6}
              luminanceThreshold={0.22}
              luminanceSmoothing={0.8}
              mipmapBlur
              radius={0.7}
            />
          </EffectComposer>

          <OrbitControls
            ref={(ref: any) => { orbitControls = ref }}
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
