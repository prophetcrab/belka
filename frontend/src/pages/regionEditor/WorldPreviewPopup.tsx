import { useRef, useEffect, useState, useCallback } from 'react'
import type { World, WorldStar, Planet, Satellite } from './types'

interface Props { world: World; onClose: () => void }

const CANVAS = 480

// 恒星系预览图 —— Canvas 绘制
function draw(canvas: HTMLCanvasElement, world: World, zoom: number, ox: number, oy: number) {
  const ctx = canvas.getContext('2d')!
  const cx = CANVAS / 2
  const cy = CANVAS / 2
  ctx.clearRect(0, 0, CANVAS, CANVAS)

  ctx.save()
  // 平移 + 以画布中心为原点缩放
  ctx.translate(cx + ox, cy + oy)
  ctx.scale(zoom, zoom)
  ctx.translate(-cx, -cy)

  const stars = world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
  const planets = world.planets || []

  // ── 恒星 ──
  const starPositions = layoutStars(stars.length, cx, cy, 30)
  stars.forEach((s, i) => {
    const sp = starPositions[i]
    drawStar(ctx, sp.x, sp.y, s)
  })

  // ── 行星 + 卫星 ──
  const orbitBase = 58
  const orbitStep = 30

  planets.forEach((p, pi) => {
    const r = orbitBase + pi * orbitStep
    drawOrbit(ctx, cx, cy, r)
    const angle = (pi * Math.PI / 3) - Math.PI / 2
    const px = cx + Math.cos(angle) * r
    const py = cy + Math.sin(angle) * r
    drawPlanet(ctx, px, py, 8, p)

    const sats = p.satellites || []
    const satOrbitBase = 14
    sats.forEach((sat, si) => {
      const sr = satOrbitBase + si * 8
      drawOrbit(ctx, px, py, sr)
      const sa = (si * Math.PI / 2) + angle
      const sx = px + Math.cos(sa) * sr
      const sy = py + Math.sin(sa) * sr
      drawPlanet(ctx, sx, sy, 4, sat)
    })
  })

  ctx.restore()
}

function layoutStars(count: number, cx: number, cy: number, spread: number): { x: number; y: number }[] {
  if (count === 1) return [{ x: cx, y: cy }]
  if (count === 2) return [{ x: cx - spread, y: cy }, { x: cx + spread, y: cy }]
  if (count === 3) return [{ x: cx, y: cy - spread * 0.85 }, { x: cx - spread, y: cy + spread * 0.5 }, { x: cx + spread, y: cy + spread * 0.5 }]
  // 4: 菱形
  return [{ x: cx - spread * 0.7, y: cy - spread * 0.7 }, { x: cx + spread * 0.7, y: cy - spread * 0.7 }, { x: cx - spread * 0.7, y: cy + spread * 0.7 }, { x: cx + spread * 0.7, y: cy + spread * 0.7 }]
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, _s: WorldStar) {
  // 外层蓝色辉光
  const g1 = ctx.createRadialGradient(x, y, 0, x, y, 24)
  g1.addColorStop(0, 'rgba(180,210,255,0.3)')
  g1.addColorStop(0.4, 'rgba(140,180,240,0.12)')
  g1.addColorStop(0.7, 'rgba(100,150,220,0.03)')
  g1.addColorStop(1, 'transparent')
  ctx.fillStyle = g1
  ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill()

  // 内层白色核心
  const g2 = ctx.createRadialGradient(x, y, 0, x, y, 10)
  g2.addColorStop(0, '#ffffff')
  g2.addColorStop(0.35, 'rgba(240,245,255,0.95)')
  g2.addColorStop(0.7, 'rgba(200,220,255,0.5)')
  g2.addColorStop(1, 'rgba(160,200,240,0.08)')
  ctx.fillStyle = g2
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill()
}

function drawOrbit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = 'rgba(180,210,240,0.22)'
  ctx.lineWidth = 0.8
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke()
}

function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, p: Planet | Satellite) {
  // 辉光
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2)
  g.addColorStop(0, 'rgba(180,210,240,0.3)')
  g.addColorStop(0.5, 'rgba(140,180,220,0.08)')
  g.addColorStop(1, 'transparent')
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(x, y, radius * 2, 0, Math.PI * 2); ctx.fill()

  // 实体
  ctx.fillStyle = 'rgba(230,240,255,0.85)'
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()

  // 名称
  if (p.name) {
    ctx.fillStyle = 'rgba(160,200,230,0.55)'
    ctx.font = `${radius <= 5 ? 8 : 10}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText(p.name, x, y - radius - 10)
  }
}

export default function WorldPreviewPopup({ world, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragging = useRef(false)
  const lastMouse = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, world, zoom, offset.x, offset.y)
  }, [world, zoom, offset])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    setZoom(z => Math.min(3, Math.max(0.3, z + delta)))
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true
    lastMouse.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current) return
    const dx = e.clientX - lastMouse.current.x
    const dy = e.clientY - lastMouse.current.y
    lastMouse.current = { x: e.clientX, y: e.clientY }
    setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }))
  }, [])

  const handleMouseUp = useCallback(() => {
    dragging.current = false
  }, [])

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{ transformStyle: 'preserve-3d' }}>
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 18,
            background: 'rgba(6,182,212,0.1)', filter: 'blur(12px)', pointerEvents: 'none',
          }} />
          <div style={{
            borderRadius: 16, position: 'relative',
            border: '1px solid rgba(6,182,212,0.25)',
            background: 'rgba(0,20,30,0.25)',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6)',
            padding: 10,
          }}>
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)', pointerEvents: 'none',
            }} />
            <div style={{
              position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4,
              border: '1.5px solid rgba(6,182,212,0.8)',
              boxShadow: '0 0 20px -4px rgba(6,182,212,0.6), 0 0 40px -10px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4,
              border: '1px solid rgba(6,182,212,0.45)',
              boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'relative', zIndex: 3, margin: 4, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)',
              border: '1px solid rgba(6,182,212,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
              padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
                <div style={{ fontSize: 18, color: 'rgba(6,182,212,0.6)', letterSpacing: '0.08em', fontWeight: 600 }}>
                  {world.name || '恒星系预览'}
                </div>
                <span style={{ fontSize: 11, color: 'rgba(6,182,212,0.3)', letterSpacing: '0.04em' }}>
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <canvas ref={canvasRef} width={CANVAS} height={CANVAS}
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                style={{ width: CANVAS, height: CANVAS, borderRadius: 8, cursor: 'grab' }} />
              <button onClick={onClose} style={{
                padding: '6px 20px', borderRadius: 6, cursor: 'pointer',
                border: '1px solid rgba(6,182,212,0.3)', background: 'rgba(6,182,212,0.08)',
                color: 'rgba(6,182,212,0.6)', fontSize: 13,
              }}>关闭</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
