import { useLayoutEffect, useRef } from 'react'
import { DISK_WIDTH, getCatalogue, KIND } from '../../galaxy/starField'
import type { useChart } from './useChart'

// 复用首页的恒星位置。只绘制一次静态俯视星光，拖动或缩放时随矢量图一起变换。
export default function GalaxyBackdrop({ chart }: { chart: ReturnType<typeof useChart> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, el.width, el.height)
    const { position, kind } = getCatalogue()
    const scale = el.width / DISK_WIDTH
    ctx.save()
    ctx.translate(el.width / 2, el.height / 2)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < kind.length; i += 3) {
      const x = position[i * 3] * scale, y = position[i * 3 + 2] * scale
      const bright = kind[i] === KIND.beacon || i % 137 === 0
      const size = bright ? 2.2 : 1
      ctx.fillStyle = bright ? 'rgba(168,233,255,.9)' : 'rgba(109,197,255,.24)'
      ctx.fillRect(x, y, size, size)
    }
    ctx.restore()
    ctx.save()
    ctx.filter = 'blur(5px)'
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(el, 0, 0)
    ctx.restore()
  }, [])

  const { x, y, scale } = chart
  const diameter = DISK_WIDTH * scale
  return <canvas ref={canvas} width="1440" height="1440" className="atlas-galaxy" aria-hidden="true"
    style={{ transform: `translate(${x - diameter / 2}px, ${y - diameter / 2}px) scale(${diameter / 1440})`,
      opacity: Math.min(.88, 55 / scale) }} />
}
