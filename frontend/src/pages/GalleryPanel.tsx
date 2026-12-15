import { assetUrl } from '../assets/urls'
import { useEffect, useRef, useState } from 'react'
import DetailFrame, { type PanelProps } from './detail/DetailFrame'
import { listArtworks } from '../api/content'
import { useResource } from '../hooks/useResource'
import type { Artwork } from '../types/content'
import './gallery.css'

/** 缩放倍率限制在 20%–800% */
const clampZoom = (v: number) => Math.min(8, Math.max(0.2, v))

/** 大图查看器：缩放 / 旋转 / 翻转 / 复位 / 拖拽平移 / 滚轮缩放 / 键盘操作 */
function Lightbox({ item, index, total, onClose, onPrev, onNext }: {
  item: Artwork; index: number; total: number
  onClose: () => void; onPrev: () => void; onNext: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null)
  const [vp, setVp] = useState({ w: 0, h: 0 })
  const dragRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const reset = () => { setZoom(1); setRot(0); setFlipH(false); setFlipV(false); setPos({ x: 0, y: 0 }) }

  // 以面板内可见的画布为准，不计玻璃倾角和工具栏。
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const observer = new ResizeObserver(([entry]) => {
      setVp({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // 键盘操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      switch (e.key) {
        case '+': case '=': setZoom(z => clampZoom(z * 1.25)); break
        case '-': case '_': setZoom(z => clampZoom(z / 1.25)); break
        case '0': reset(); break
        case 'r': case 'R': setRot(r => r + 90); break
        case 'ArrowLeft': onPrev(); break
        case 'ArrowRight': onNext(); break
        default: return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onPrev, onNext])

  // 滚轮缩放。必须用非被动（passive: false）的原生监听——React 的 onWheel 是被动监听，
  // 在里面 preventDefault 会被浏览器忽略并告警。
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setZoom(z => clampZoom(z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // 拖拽平移
  const onDown = (e: React.PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { sx: e.clientX, sy: e.clientY, px: pos.x, py: pos.y }
    setDragging(true)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d || !e.isPrimary) return
    setPos({ x: d.px + (e.clientX - d.sx), y: d.py + (e.clientY - d.sy) })
  }
  const onUp = () => { dragRef.current = null; setDragging(false) }

  const quarterTurn = rot % 180 !== 0
  const fit = nat ? Math.min(vp.w / (quarterTurn ? nat.h : nat.w), vp.h / (quarterTurn ? nat.w : nat.h)) : 1
  const dispW = nat ? nat.w * fit * zoom : undefined
  const dispH = nat ? nat.h * fit * zoom : undefined
  const transform = `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px) rotate(${rot}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`
  const imgStyle: React.CSSProperties = nat
    ? { width: dispW, height: dispH, maxWidth: 'none', maxHeight: 'none', transform }
    : { maxWidth: '100%', maxHeight: '100%', transform }

  return (
    <>
      <div className="detail-heading">
        <button className="detail-back" onClick={onClose} autoFocus>◂ 返回画廊</button>
        <h3 className="gallery-title" title={item.title}>{item.title}</h3>
        <span className="collection-count">{index + 1} / {total}</span>
      </div>
      <div ref={stageRef} className={`lb-stage${dragging ? ' dragging' : ''}`}
        onPointerDown={onDown} onPointerMove={onMove} onLostPointerCapture={onUp}
        onDoubleClick={reset}>
        <img className="lb-img" src={assetUrl(item.image_url)} alt={item.title} draggable={false}
          onLoad={e => { const el = e.currentTarget; if (el.naturalWidth) setNat({ w: el.naturalWidth, h: el.naturalHeight }) }}
          style={imgStyle} />
      </div>

      {/* 下方工具栏 */}
      <div className="lb-bar" role="group" aria-label="图片工具">
        <button className="lb-btn" aria-label="缩小" title="缩小 (-)" onClick={() => setZoom(z => clampZoom(z / 1.25))}>−</button>
        <span className="lb-pct">{Math.round(zoom * 100)}%</span>
        <button className="lb-btn" aria-label="放大" title="放大 (+)" onClick={() => setZoom(z => clampZoom(z * 1.25))}>+</button>
        <span className="lb-sep" />
        <button className="lb-btn" aria-label="左旋" title="左旋" onClick={() => setRot(r => r - 90)}>⟲</button>
        <button className="lb-btn" aria-label="右旋" title="右旋 (R)" onClick={() => setRot(r => r + 90)}>⟳</button>
        <button className="lb-btn" aria-label="水平翻转" aria-pressed={flipH} title="水平翻转" onClick={() => setFlipH(v => !v)}>⇋</button>
        <button className="lb-btn" aria-label="垂直翻转" aria-pressed={flipV} title="垂直翻转" onClick={() => setFlipV(v => !v)}>⇅</button>
        <span className="lb-sep" />
        <button className="lb-btn" aria-label="上一张" title="上一张 (←)" onClick={onPrev}>◂</button>
        <button className="lb-btn" aria-label="下一张" title="下一张 (→)" onClick={onNext}>▸</button>
        <span className="lb-sep" />
        <button className="lb-btn" title="复位 (0)" onClick={reset}>复位</button>
      </div>
    </>
  )
}

export default function GalleryPanel({ anchor, onClose }: PanelProps) {
  const { data: items, error: failed } = useResource(listArtworks)
  const [view, setView] = useState<number | null>(null)

  function step(delta: number) {
    if (view !== null && items?.length) setView((view + delta + items.length) % items.length)
  }
  const back = () => setView(null)

  return (
    <DetailFrame anchor={anchor} title="画廊" onClose={onClose} onEscape={view !== null ? back : onClose}>
      <section className="detail-section gallery-content"
        onContextMenu={e => e.preventDefault()} onDragStart={e => e.preventDefault()}>
        {view !== null && items && (
          <Lightbox key={items[view].id} item={items[view]} index={view} total={items.length}
            onClose={back} onPrev={() => step(-1)} onNext={() => step(1)} />
        )}
        <div className="collection-list" hidden={view !== null}>
          <div className="detail-heading">
            <h3>全部作品</h3>
            {items && <span className="collection-count">{items.length} 幅</span>}
          </div>
          {items?.length ? (
            <div className="detail-scroll gal-grid">
              {items.map((item, index) => (
                <button key={item.id} className="gal-item" onClick={() => setView(index)}>
                  <img src={assetUrl(item.thumb_url || item.image_url)} alt="" draggable={false} loading="lazy" />
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="detail-message" role="status">
              {failed ? '画廊暂不可用' : !items ? '读取中…' : '画廊暂无作品'}
            </p>
          )}
        </div>
      </section>
    </DetailFrame>
  )
}
