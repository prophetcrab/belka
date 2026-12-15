import { useEffect, useRef, useState } from 'react'

const initialView = { scale: 1, x: 0, y: 0 }

// 按 object-fit: contain 后的实际图像限制平移，避免整张图被拖出视野。
function imageBounds(image: HTMLImageElement) {
  const { naturalWidth: w, naturalHeight: h, clientWidth, clientHeight } = image
  const fit = w && h ? Math.min(clientWidth / w, clientHeight / h) : 0
  return { width: w * fit, height: h * fit }
}

function constrain(view: typeof initialView, bounds: ReturnType<typeof imageBounds>) {
  const limit = (value: number, size: number) => {
    const max = size * view.scale / 2
    return Math.max(-max, Math.min(max, value))
  }
  return { scale: view.scale, x: limit(view.x, bounds.width), y: limit(view.y, bounds.height) }
}

export default function PortraitViewport({ src, label }: { src: string; label: string }) {
  const stage = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [view, setView] = useState(initialView)

  useEffect(() => {
    const el = stage.current
    const img = image.current
    if (!el || !img) return
    const zoom = (event: WheelEvent) => {
      event.preventDefault()
      event.stopPropagation()
      if (!event.deltaY) return
      const rect = el.getBoundingClientRect()
      const x = event.clientX - rect.left - rect.width / 2
      const y = event.clientY - rect.top - rect.height / 2
      const bounds = imageBounds(img)
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1
      const delta = Math.max(-200, Math.min(200, event.deltaY * unit))
      setView(prev => {
        const scale = Math.min(8, Math.max(0.2, prev.scale * Math.exp(-delta * 0.002)))
        const ratio = scale / prev.scale
        // 以鼠标为缩放中心，保持指针下的图像位置不变。
        return constrain({ scale, x: x + (prev.x - x) * ratio, y: y + (prev.y - y) * ratio }, bounds)
      })
    }
    el.addEventListener('wheel', zoom, { passive: false })
    return () => el.removeEventListener('wheel', zoom)
  }, [])

  function endDrag() {
    drag.current = null
    setDragging(false)
  }

  return (
    <div ref={stage} className="dossier-viewport" data-dragging={dragging || undefined}
      title="滚轮缩放 · 按住左键拖动 · 双击复位"
      onDoubleClick={() => setView(initialView)}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        setDragging(true)
      }}
      onPointerMove={event => {
        const last = drag.current
        if (!last || last.id !== event.pointerId || !image.current) return
        const dx = event.clientX - last.x
        const dy = event.clientY - last.y
        last.x = event.clientX
        last.y = event.clientY
        const bounds = imageBounds(image.current)
        setView(prev => constrain({ ...prev, x: prev.x + dx, y: prev.y + dy }, bounds))
      }}
      onLostPointerCapture={endDrag}>
      <img ref={image} src={src} alt={label} draggable={false}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }} />
    </div>
  )
}
