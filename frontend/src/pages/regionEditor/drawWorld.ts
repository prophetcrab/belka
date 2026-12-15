import type { World, WorldStar, Planet, Satellite } from '../../types/map'

export const CANVAS = 520

export function drawWorld(canvas: HTMLCanvasElement, world: World, zoom: number, ox: number, oy: number) {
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
