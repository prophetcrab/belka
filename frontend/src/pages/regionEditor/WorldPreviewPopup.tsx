import { useRef, useEffect, useState, useCallback } from 'react'
import type { World, WorldStar, Planet, Satellite, City } from './types'
import { Card, CardTitle, HoverCell } from '../../components/DetailCards'

interface Props { world: World; onClose: () => void }

const CANVAS = 520

const STAR_LABELS: Record<string, string> = { O: 'O型', B: 'B型', A: 'A型', F: 'F型', G: 'G型', K: 'K型', M: 'M型', WD: '白矮星', NS: '中子星', BH: '黑洞' }
const PLANET_TYPE_COLORS: Record<string, string> = {
  '大陆': 'rgba(129,199,132,0.6)', '岩石': 'rgba(189,189,189,0.6)', '沙漠': 'rgba(255,213,128,0.6)',
  '气态': 'rgba(255,183,128,0.6)', '熔岩': 'rgba(255,138,101,0.6)', '冰': 'rgba(179,229,252,0.6)',
  '海洋': 'rgba(100,181,246,0.6)', '森林': 'rgba(102,187,106,0.6)', '都市': 'rgba(255,241,118,0.6)',
  '人工构造体': 'rgba(206,147,216,0.6)',
}

// ── Canvas 绘制函数（不变） ──
function draw(canvas: HTMLCanvasElement, world: World, zoom: number, ox: number, oy: number) {
  const ctx = canvas.getContext('2d')!
  const cx = CANVAS / 2
  const cy = CANVAS / 2
  ctx.clearRect(0, 0, CANVAS, CANVAS)

  ctx.save()
  ctx.translate(cx + ox, cy + oy)
  ctx.scale(zoom, zoom)
  ctx.translate(-cx, -cy)

  const stars = world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
  const planets = world.planets || []

  const starPositions = layoutStars(stars.length, cx, cy, 30)
  stars.forEach((s, i) => {
    const sp = starPositions[i]
    drawStar(ctx, sp.x, sp.y, s)
  })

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
  return [{ x: cx - spread * 0.7, y: cy - spread * 0.7 }, { x: cx + spread * 0.7, y: cy - spread * 0.7 }, { x: cx - spread * 0.7, y: cy + spread * 0.7 }, { x: cx + spread * 0.7, y: cy + spread * 0.7 }]
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, _s: WorldStar) {
  const g1 = ctx.createRadialGradient(x, y, 0, x, y, 24)
  g1.addColorStop(0, 'rgba(180,210,255,0.3)')
  g1.addColorStop(0.4, 'rgba(140,180,240,0.12)')
  g1.addColorStop(0.7, 'rgba(100,150,220,0.03)')
  g1.addColorStop(1, 'transparent')
  ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill()

  const g2 = ctx.createRadialGradient(x, y, 0, x, y, 10)
  g2.addColorStop(0, '#ffffff')
  g2.addColorStop(0.35, 'rgba(240,245,255,0.95)')
  g2.addColorStop(0.7, 'rgba(200,220,255,0.5)')
  g2.addColorStop(1, 'rgba(160,200,240,0.08)')
  ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill()
}

function drawOrbit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = 'rgba(180,210,240,0.22)'; ctx.lineWidth = 0.8
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke()
}

function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, p: Planet | Satellite) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2)
  g.addColorStop(0, 'rgba(180,210,240,0.3)')
  g.addColorStop(0.5, 'rgba(140,180,220,0.08)')
  g.addColorStop(1, 'transparent')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, radius * 2, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(230,240,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()
  if (p.name) {
    ctx.fillStyle = 'rgba(160,200,230,0.55)'; ctx.font = `${radius <= 5 ? 8 : 10}px sans-serif`
    ctx.textAlign = 'center'; ctx.fillText(p.name, x, y - radius - 10)
  }
}

// ═══════════════════════════════════════════
// 玻璃面板容器
// ═══════════════════════════════════════════
function GlassPanel({ width, children, noPad }: { width?: number; children: React.ReactNode; noPad?: boolean }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 14, position: 'relative',
        border: hovered ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.2)',
        background: hovered ? 'rgba(0,24,36,0.42)' : 'rgba(0,18,28,0.32)',
        backdropFilter: 'blur(8px)',
        boxShadow: hovered
          ? '0 0 40px -14px rgba(6,182,212,0.35), 0 12px 40px -16px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.16)'
          : '0 0 30px -14px rgba(6,182,212,0.18), 0 10px 36px -16px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.08)',
        transition: 'all 0.4s ease',
        width: width,
        overflow: 'hidden',
      }}>
      {/* 顶部发光 */}
      <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, zIndex: 5, background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.35), transparent)', pointerEvents: 'none' }} />
      {/* 外发光边框 */}
      <div style={{ position: 'absolute', inset: 4, borderRadius: 12, pointerEvents: 'none', zIndex: 4, border: '1.5px solid rgba(6,182,212,0.7)', boxShadow: '0 0 16px -4px rgba(6,182,212,0.5), 0 0 32px -8px rgba(6,182,212,0.25), inset 0 0 20px -8px rgba(6,182,212,0.3)' }} />
      <div style={{ position: 'absolute', inset: 8, borderRadius: 10, pointerEvents: 'none', zIndex: 4, border: '1px solid rgba(6,182,212,0.4)', boxShadow: '0 0 8px -2px rgba(6,182,212,0.25)' }} />
      {/* 内容 */}
      <div style={{
        position: 'relative', zIndex: 3, margin: 10, borderRadius: 10,
        background: 'rgba(0,18,26,0.78)', border: '1px solid rgba(6,182,212,0.18)',
        boxShadow: 'inset 0 0 40px -20px rgba(6,182,212,0.08)',
        padding: noPad ? 0 : 18, display: 'flex', flexDirection: 'column', gap: 14,
        height: noPad ? '100%' : undefined,
      }}>
        {children}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════
// 预览图面板（左）
// ═══════════════════════════════════════════
function PreviewCanvas({ world }: { world: World }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragging = useRef(false)
  const lastMouse = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, world, zoom, offset.x, offset.y)
  }, [world, zoom, offset])

  // 滚轮缩放：React 的 onWheel 是被动监听，里面 preventDefault 会被忽略；
  // 改成挂在 canvas 上的原生非被动监听
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setZoom(z => Math.min(3, Math.max(0.3, z + (e.deltaY > 0 ? -0.1 : 0.1))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => { dragging.current = true; lastMouse.current = { x: e.clientX, y: e.clientY } }, [])
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current) return
    const dx = e.clientX - lastMouse.current.x; const dy = e.clientY - lastMouse.current.y
    lastMouse.current = { x: e.clientX, y: e.clientY }
    setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }))
  }, [])
  const handleMouseUp = useCallback(() => { dragging.current = false }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(6,182,212,0.5)', flexShrink: 0 }} />
        <span style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.08em', fontWeight: 600 }}>
          {world.name || '恒星系预览'}
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 10, color: 'rgba(6, 182, 212, 0.55)', fontFamily: 'Consolas, monospace' }}>
          {Math.round(zoom * 100)}%
        </span>
      </div>
      <canvas ref={canvasRef} width={CANVAS} height={CANVAS}
        onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
        style={{ width: CANVAS, height: CANVAS, borderRadius: 8, cursor: 'grab' }} />
    </div>
  )
}

// ═══════════════════════════════════════════
// 世界信息面板（右）
// ═══════════════════════════════════════════
function WorldInfoPanel({ world }: { world: World }) {
  const stars = world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }]
  const planets = world.planets || []

  const totalSatellites = planets.reduce((sum, p) => sum + (p.satellites || []).length, 0)
  const totalCities = planets.reduce((sum, p) =>
    sum + (p.cities || []).length + (p.satellites || []).reduce((s, sat) => s + (sat.cities || []).length, 0), 0)

  return (
    <div style={{
      flex: 1, maxHeight: CANVAS + 40,
      overflow: 'auto',
      display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      {/* 标题 */}
      <div>
        <h2 style={{
          fontSize: 26, fontWeight: 700, letterSpacing: '0.06em',
          color: '#e8f4ff', margin: 0, marginBottom: 4,
          textShadow: '0 0 20px rgba(6,182,212,0.3), 0 0 40px rgba(6,182,212,0.1), 0 1px 2px rgba(0,0,0,0.5)',
        }}>
          {world.name || '(未命名)'}
        </h2>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          {world.affiliation && (
            <span style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', fontWeight: 500 }}>
              势力: {world.affiliation}
            </span>
          )}
        </div>
      </div>

      {/* 统计概览 */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8,
      }}>
        <StatBadge label="恒星" value={stars.length} />
        <StatBadge label="行星" value={planets.length} />
        <StatBadge label="卫星" value={totalSatellites} />
        <StatBadge label="城市" value={totalCities} />
      </div>

      {/* 简介 */}
      {world.description && (
        <Card>
          <CardTitle>简介</CardTitle>
          <p style={{ margin: 0, lineHeight: 2, fontSize: 14, letterSpacing: '0.04em', color: 'rgba(190, 215, 230, 0.88)' }}>
            {world.description}
          </p>
        </Card>
      )}

      {/* 恒星 */}
      <Card>
        <CardTitle>{`恒星 · ${stars.length}`}</CardTitle>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {stars.map((s, i) => (
            <HoverCell key={i}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: 'rgba(220,240,255,0.85)', letterSpacing: '0.03em' }}>
                  {s.name || '(未命名)'}
                </span>
                <span style={{
                  fontSize: 11, padding: '3px 8px', borderRadius: 4,
                  background: `${s.color}18`, color: s.color,
                  letterSpacing: '0.06em', fontWeight: 500,
                }}>
                  {STAR_LABELS[s.type] || s.type}
                </span>
              </div>
            </HoverCell>
          ))}
        </div>
      </Card>

      {/* 行星 */}
      <Card>
        <CardTitle>{`行星 · ${planets.length}`}</CardTitle>
        {planets.length === 0 ? (
          <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.55)', fontStyle: 'italic', letterSpacing: '0.03em', textAlign: 'center', padding: '20px 0' }}>
            此恒星系暂无行星数据
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {planets.map((p, pi) => (
              <PlanetDetail key={pi} planet={p} index={pi} />
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

// ═══════════════════════════════════════════
// 行星详情卡
// ═══════════════════════════════════════════
function PlanetDetail({ planet: p, index }: { planet: Planet; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const typeColor = PLANET_TYPE_COLORS[p.type] || 'rgba(180,200,220,0.4)'
  const detailCount = (p.satellites || []).length + (p.cities || []).length

  return (
    <div style={{
      borderRadius: 8, overflow: 'hidden',
      border: '1px solid rgba(6,182,212,0.1)',
      background: 'rgba(6,182,212,0.03)',
      transition: 'all 0.3s ease',
    }}>
      {/* 标题行 */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: '8px 10px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 10,
          userSelect: 'none', transition: 'background 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(6,182,212,0.05)'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
      >
        <span style={{
          fontSize: 10, color: 'rgba(6, 182, 212, 0.66)',
          transition: 'transform 0.25s', transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
        }}>▶</span>
        <span style={{ fontSize: 11, fontFamily: 'Consolas, monospace', color: 'rgba(6, 182, 212, 0.66)' }}>
          #{index + 1}
        </span>
        <span style={{
          fontSize: 14, fontWeight: 500, letterSpacing: '0.04em',
          color: p.name ? 'rgba(200,230,255,0.7)' : 'rgba(255,255,255,0.18)',
        }}>{p.name || '(未命名行星)'}</span>
        <span style={{
          fontSize: 10, padding: '2px 6px', borderRadius: 3,
          background: 'rgba(255,255,255,0.04)',
          color: typeColor, letterSpacing: '0.06em',
        }}>{p.type}</span>
        {detailCount > 0 && (
          <span style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.55)', marginLeft: 'auto' }}>
            {detailCount > 0 ? `+${detailCount}` : ''}
          </span>
        )}
      </div>

      {/* 展开的详情 */}
      {expanded && (
        <div style={{
          padding: '2px 10px 12px 32px', display: 'flex', flexDirection: 'column', gap: 8,
          animation: 'fadeInDown 0.25s ease',
        }}>
          <style>{`@keyframes fadeInDown { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }`}</style>

          {/* 属性网格 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
            {p.diameter && <StatCell label="直径" value={p.diameter} />}
            {p.tempRange && <StatCell label="温度" value={p.tempRange + '°C'} />}
            {p.habitability && <StatCell label="宜居性" value={p.habitability} />}
            {p.population && <StatCell label="人口" value={p.population} />}
            {p.magicDensity && <StatCell label="魔力浓度" value={p.magicDensity + ' mu'} />}
            {p.magicAttribute && <StatCell label="魔力属性" value={p.magicAttribute} />}
            {p.cityType && <StatCell label="城市类型" value={p.cityType} />}
          </div>

          {/* 适应物种 */}
          {(p.species || []).length > 0 && (
            <div>
              <div style={{ fontSize: 10, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em', marginBottom: 4 }}>适应物种</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {p.species!.map(sp => (
                  <span key={sp} style={{
                    fontSize: 11, padding: '2px 8px', borderRadius: 4,
                    background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.2)',
                    color: 'rgba(180, 210, 230, 0.76)', letterSpacing: '0.04em',
                  }}>{sp}</span>
                ))}
              </div>
            </div>
          )}

          {/* 简介 */}
          {p.description && (
            <div style={{ fontSize: 13, lineHeight: 1.8, color: 'rgba(160, 190, 210, 0.76)', letterSpacing: '0.03em', paddingLeft: 10, borderLeft: '2px solid rgba(6,182,212,0.18)' }}>
              {p.description}
            </div>
          )}

          {/* 势力 */}
          {p.affiliation && (
            <div style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.04em' }}>
              势力: {p.affiliation}
            </div>
          )}

          {/* 城市 */}
          {(p.cities || []).length > 0 && (
            <div>
              <div style={{ fontSize: 10, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em', marginBottom: 4 }}>城市</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {p.cities!.map((c, ci) => (
                  <CityItem key={ci} city={c} />
                ))}
              </div>
            </div>
          )}

          {/* 卫星 */}
          {(p.satellites || []).length > 0 && (
            <div>
              <div style={{ fontSize: 10, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em', marginBottom: 4 }}>卫星</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {p.satellites!.map((sat, si) => (
                  <SatelliteDetail key={si} sat={sat} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════
// 卫星详情
// ═══════════════════════════════════════════
function SatelliteDetail({ sat }: { sat: Satellite }) {
  const [expanded, setExpanded] = useState(false)
  const typeColor = PLANET_TYPE_COLORS[sat.type] || 'rgba(160,190,210,0.3)'
  const hasDetails = sat.diameter || sat.habitability || sat.population || (sat.cities || []).length > 0

  return (
    <div style={{ borderRadius: 6, border: '1px solid rgba(6,182,212,0.06)', background: 'rgba(6,182,212,0.015)', overflow: 'hidden' }}>
      <div
        onClick={() => hasDetails && setExpanded(!expanded)}
        style={{
          padding: '5px 8px', display: 'flex', alignItems: 'center', gap: 6,
          cursor: hasDetails ? 'pointer' : 'default', userSelect: 'none',
        }}>
        <span style={{
          fontSize: 8, color: 'rgba(6, 182, 212, 0.66)',
          transition: 'transform 0.25s',
          transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
          opacity: hasDetails ? 1 : 0,
        }}>▶</span>
        <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'rgba(6,182,212,0.25)', flexShrink: 0 }} />
        <span style={{ fontSize: 12, fontWeight: 500, color: sat.name ? 'rgba(180,210,230,0.55)' : 'rgba(255,255,255,0.15)', letterSpacing: '0.03em' }}>
          {sat.name || '(未命名卫星)'}
        </span>
        <span style={{ fontSize: 9, color: typeColor, letterSpacing: '0.04em' }}>{sat.type}</span>
      </div>
      {expanded && (
        <div style={{
          padding: '2px 8px 10px 22px', display: 'flex', flexDirection: 'column', gap: 5,
          animation: 'fadeInDown 0.25s ease',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 4 }}>
            {sat.diameter && <StatCell label="直径" value={sat.diameter} compact />}
            {sat.tempRange && <StatCell label="温度" value={sat.tempRange + '°C'} compact />}
            {sat.habitability && <StatCell label="宜居性" value={sat.habitability} compact />}
            {sat.population && <StatCell label="人口" value={sat.population} compact />}
            {sat.magicDensity && <StatCell label="魔力浓度" value={sat.magicDensity + ' mu'} compact />}
            {sat.magicAttribute && <StatCell label="魔力属性" value={sat.magicAttribute} compact />}
          </div>
          {(sat.species || []).length > 0 && (
            <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
              {sat.species!.map(sp => (
                <span key={sp} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, background: 'rgba(6,182,212,0.08)', color: 'rgba(160, 200, 220, 0.66)' }}>{sp}</span>
              ))}
            </div>
          )}
          {sat.affiliation && <div style={{ fontSize: 11, color: 'rgba(6, 182, 212, 0.66)' }}>势力: {sat.affiliation}</div>}
          {sat.description && <div style={{ fontSize: 11, lineHeight: 1.6, color: 'rgba(140, 170, 190, 0.66)' }}>{sat.description}</div>}
          {(sat.cities || []).map((c, ci) => <CityItem key={ci} city={c} compact />)}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════
// 城市条目
// ═══════════════════════════════════════════
function CityItem({ city, compact }: { city: City; compact?: boolean }) {
  return (
    <div style={{
      display: 'flex', gap: 6, alignItems: 'center',
      padding: compact ? '2px 6px' : '3px 8px',
      borderRadius: 4, background: 'rgba(6,182,212,0.03)',
      fontSize: 11, color: 'rgba(160, 200, 220, 0.66)',
    }}>
      <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(6,182,212,0.3)', flexShrink: 0 }} />
      <span>{city.name || '(未命名)'}</span>
      {city.population && <span style={{ color: 'rgba(255, 255, 255, 0.55)' }}>{city.population}</span>}
    </div>
  )
}

// ═══════════════════════════════════════════
// 统计徽章
// ═══════════════════════════════════════════
function StatBadge({ label, value }: { label: string; value: number }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '10px 14px', borderRadius: 8, textAlign: 'center' as const,
        border: hovered ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.12)',
        background: hovered ? 'rgba(6,182,212,0.08)' : 'rgba(6,182,212,0.03)',
        boxShadow: hovered ? '0 0 16px -4px rgba(6,182,212,0.25)' : 'none',
        transform: hovered ? 'translateY(-2px)' : 'none',
        transition: 'all 0.3s ease',
        cursor: 'default',
      }}>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'rgba(220,240,255,0.85)', letterSpacing: '0.04em', marginBottom: 2 }}>
        {value}
      </div>
      <div style={{ fontSize: 11, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.08em', fontWeight: 600 }}>
        {label}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════
// 属性标签
// ═══════════════════════════════════════════
function StatCell({ label, value, compact }: { label: string; value: string; compact?: boolean }) {
  return (
    <HoverCell compact={compact}>
      <div style={{ fontSize: compact ? 9 : 10, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.05em', marginBottom: 1 }}>{label}</div>
      <div style={{ fontSize: compact ? 11 : 12, color: 'rgba(200, 220, 240, 0.88)', letterSpacing: '0.03em' }}>{value}</div>
    </HoverCell>
  )
}

// ═══════════════════════════════════════════
// 主组件
// ═══════════════════════════════════════════
export default function WorldPreviewPopup({ world, onClose }: Props) {
  const [closeHovered, setCloseHovered] = useState(false)

  return (
    <div
      style={{
        position: 'absolute', inset: 0, zIndex: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.55)',
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ display: 'flex', gap: 20, alignItems: 'stretch' }}>
        {/* 左 —— 星系预览图面板 */}
        <GlassPanel width={CANVAS + 36}>
          <PreviewCanvas world={world} />
        </GlassPanel>

        {/* 右 —— 世界信息面板 */}
        <GlassPanel width={560}>
          <WorldInfoPanel world={world} />
        </GlassPanel>
      </div>

      {/* 统一关闭按钮 */}
      <button
        onClick={onClose}
        onMouseEnter={() => setCloseHovered(true)}
        onMouseLeave={() => setCloseHovered(false)}
        style={{
          position: 'fixed', top: 24, right: 28, zIndex: 65,
          width: 40, height: 40, borderRadius: '50%', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: closeHovered ? '1px solid rgba(248,113,113,0.5)' : '1px solid rgba(255,255,255,0.15)',
          background: closeHovered ? 'rgba(248,113,113,0.18)' : 'rgba(0,0,0,0.4)',
          color: closeHovered ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)',
          fontSize: 18, transition: 'all 0.3s ease',
          boxShadow: closeHovered ? '0 0 20px rgba(248,113,113,0.3)' : 'none',
        }}
      >✕</button>
    </div>
  )
}
