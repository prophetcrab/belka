import { useEffect, useMemo, useRef, useState } from 'react'
import { DISK_WIDTH, getCatalogue, KIND } from '../../galaxy/starField'
import type { StarRegion } from '../../types/map'
import { sectorBorders } from './mapGeometry'

// 以首页星表的实际位置和色温合成俯视图。弥散光单独模糊，保留前景的星点。
function drawPlate(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { position, kind, color, size } = getCatalogue()
  const scale = canvas.width / DISK_WIDTH
  const center = canvas.width / 2
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < kind.length; i++) {
    const j = i * 3
    const x = center + position[j] * scale, y = center + position[j + 2] * scale
    const blue = color[j + 2] > color[j]
    const bright = kind[i] === KIND.beacon || size[i] > 2.8
    if (kind[i] === KIND.hii) ctx.fillStyle = '#ff7188aa'
    else if (bright) ctx.fillStyle = blue ? '#b6ecffdf' : '#ffeacdce'
    else ctx.fillStyle = blue ? '#67baff89' : '#bfcfff43'
    const width = bright ? 2.4 : Math.max(.85, size[i] * .85)
    ctx.fillRect(x, y, width, width)
  }
  ctx.save()
  ctx.filter = 'blur(6px)'
  ctx.drawImage(canvas, 0, 0)
  ctx.filter = 'blur(24px)'
  ctx.globalAlpha = .52
  ctx.drawImage(canvas, 0, 0)
  ctx.restore()
  // 核球中央每像素叠加数十颗星，压低其曝光，显出中央棒和横穿银心的边界。
  const exposure = ctx.createRadialGradient(center, center, 0, center, center, center * .48)
  exposure.addColorStop(0, '#0002')
  exposure.addColorStop(.35, '#0003')
  exposure.addColorStop(.7, '#0009')
  exposure.addColorStop(1, '#000')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = exposure
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
  ctx.save()
  ctx.translate(center, center)
  ctx.rotate(Math.atan(.25))
  ctx.scale(1, .48)
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, center * .36)
  core.addColorStop(0, '#fff6cb')
  core.addColorStop(.18, '#ffc484df')
  core.addColorStop(.55, '#ff9b4350')
  core.addColorStop(1, '#ff814000')
  ctx.fillStyle = core
  ctx.fillRect(-center, -center, canvas.width, canvas.height)
  ctx.restore()
}

export default function GalaxyPlate({ regions }: { regions: StarRegion[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [show, setShow] = useState(false)
  const borders = useMemo(() => sectorBorders(regions.map(r => r.controlPoints)), [regions])
  useEffect(() => { drawPlate(canvas.current!) }, [])
  return (
    <div className="galaxy-plate" data-overlay={show}>
      <div role="img" aria-label={show ? 'M34 星盘与帝国八大星区投影' : 'M34 双主臂与双次臂俯视星图'}>
        <canvas ref={canvas} width="960" height="960" />
        <svg viewBox={[-DISK_WIDTH / 2, -DISK_WIDTH / 2, DISK_WIDTH, DISK_WIDTH].join(' ')} fill="none" aria-hidden="true">
          <circle r="8.95" stroke="#a7e8ff38" strokeWidth=".025" />
          <circle r="8.77" pathLength="120" stroke="#a7e8ff78" strokeDasharray=".07 .93" strokeWidth=".12" />
          <g className="galaxy-borders" opacity={show ? 1 : 0} strokeLinejoin="round">
            {regions.map(r => <polygon key={r.id} points={r.controlPoints.join(' ')} fill="#35defd26" />)}
            <path d={borders.inner} stroke="#8feefea8" strokeWidth=".045" />
            <path d={borders.outer} stroke="#9ff7ff" strokeWidth=".085" />
          </g>
        </svg>
      </div>
      <button aria-pressed={show} onClick={() => setShow(!show)}>
        <svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" fill="none" aria-hidden="true">
          <path d="M2 7 10 3 18 7 10 11Z M2 10.5 10 14.5 18 10.5 M2 14 10 18 18 14" />
        </svg>
        帝国疆域
      </button>
    </div>
  )
}
