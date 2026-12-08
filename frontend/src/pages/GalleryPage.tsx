import { useEffect, useRef, useState } from 'react'

// ══════════════════════════════════════════════════════════
// 画廊 —— 大基板 + 图片横向排列
//   基板：整块玻璃面板；图片带边缘沿横向排列（超出可横向滚动）
//   点击图片查看大图（灯箱）。沿用站内极简线条语言。
// ══════════════════════════════════════════════════════════

const LINE = '206,222,234'
const CYAN = '103,232,249'
const MONO = 'Consolas, "SF Mono", monospace'
const SERIF = '"Noto Serif SC", "SimSun", serif'

/** 缩放倍率限制在 20%–800% */
const clampZoom = (v: number) => Math.min(8, Math.max(0.2, v))

interface Artwork {
  id: number
  title: string
  image_url: string
  thumb_url?: string
  category?: string
  description?: string
  created_at?: string
}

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
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const dragRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const reset = () => { setZoom(1); setRot(0); setFlipH(false); setFlipV(false); setPos({ x: 0, y: 0 }) }

  // 切换图片时复位
  useEffect(() => { reset(); setNat(null) }, [item.id])

  // 视口变化时重算基准尺寸
  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // 键盘操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape': onClose(); break
        case '+': case '=': setZoom(z => clampZoom(z * 1.25)); break
        case '-': case '_': setZoom(z => clampZoom(z / 1.25)); break
        case '0': reset(); break
        case 'r': case 'R': setRot(r => r + 90); break
        case 'ArrowLeft': onPrev(); break
        case 'ArrowRight': onNext(); break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, onPrev, onNext])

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
  const onDown = (e: React.MouseEvent) => {
    dragRef.current = { sx: e.clientX, sy: e.clientY, px: pos.x, py: pos.y }
    setDragging(true)
  }
  const onMove = (e: React.MouseEvent) => {
    const d = dragRef.current
    if (!d) return
    setPos({ x: d.px + (e.clientX - d.sx), y: d.py + (e.clientY - d.sy) })
  }
  const onUp = () => { dragRef.current = null; setDragging(false) }

  // 展示尺寸直接写在元素上（不用 transform 缩放）：浏览器会按此尺寸栅格化，
  // 避免「按基准尺寸栅格化后再被合成器拉伸」造成的模糊。
  // fit = 适应屏幕的基准比例；乘 zoom 即当前倍率下的真实显示像素。
  const fit = nat ? Math.min(vp.w * 0.92 / nat.w, vp.h * 0.88 / nat.h) : 1
  const dispW = nat ? nat.w * fit * zoom : undefined
  const dispH = nat ? nat.h * fit * zoom : undefined
  const transform = `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px) rotate(${rot}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`
  const imgStyle: React.CSSProperties = nat
    ? { width: dispW, height: dispH, maxWidth: 'none', maxHeight: 'none', transform }
    : { maxWidth: '92vw', maxHeight: '88vh', transform }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(2,6,12,0.92)', backdropFilter: 'blur(10px)' }}>
      {/* 顶栏：标题 + 计数 */}
      <div className="lb-top">
        <span className="lb-title">{item.title}</span>
        <span className="lb-count">{index + 1} / {total}</span>
      </div>

      {/* 关闭 */}
      <button onClick={onClose} className="lb-btn" title="关闭 (Esc)"
        style={{ position: 'absolute', top: 16, right: 'clamp(20px,3vw,44px)', zIndex: 4, background: 'rgba(6,16,26,0.5)' }}>✕</button>

      {/* 舞台：拖拽平移、滚轮缩放 */}
      <div ref={stageRef} className={`lb-stage${dragging ? ' dragging' : ''}`}
        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
        onDoubleClick={reset}>
        <img className="lb-img" src={item.image_url} alt={item.title} draggable={false}
          onLoad={e => { const el = e.currentTarget; if (el.naturalWidth) setNat({ w: el.naturalWidth, h: el.naturalHeight }) }}
          style={imgStyle} />
      </div>

      {/* 下方工具栏 */}
      <div className="lb-bar" onMouseDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
        <button className="lb-btn" title="缩小 (-)" onClick={() => setZoom(z => clampZoom(z / 1.25))}>−</button>
        <span className="lb-pct">{Math.round(zoom * 100)}%</span>
        <button className="lb-btn" title="放大 (+)" onClick={() => setZoom(z => clampZoom(z * 1.25))}>+</button>
        <span className="lb-sep" />
        <button className="lb-btn" title="左旋 (R)" onClick={() => setRot(r => r - 90)}>⟲</button>
        <button className="lb-btn" title="右旋 (R)" onClick={() => setRot(r => r + 90)}>⟳</button>
        <button className="lb-btn" title="水平翻转" onClick={() => setFlipH(v => !v)}>⇋</button>
        <button className="lb-btn" title="垂直翻转" onClick={() => setFlipV(v => !v)}>⇅</button>
        <span className="lb-sep" />
        <button className="lb-btn" title="上一张 (←)" onClick={onPrev}>◂</button>
        <button className="lb-btn" title="下一张 (→)" onClick={onNext}>▸</button>
        <span className="lb-sep" />
        <button className="lb-btn" title="复位 (0)" onClick={reset}>复位</button>
      </div>
    </div>
  )
}

export default function GalleryPage({ onExit }: { onExit?: () => void }) {
  const [items, setItems] = useState<Artwork[]>([])
  const [view, setView] = useState<Artwork | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/gallery').then(r => r.json()).then(j => {
      if (!alive) return
      if (j.code === 200 && Array.isArray(j.data)) setItems(j.data)
      else setFailed(true)
    }).catch(() => { if (alive) setFailed(true) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  // Esc：优先关闭大图，否则返回主页
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (view) setView(null); else onExit?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, onExit])

  // 图片保护：屏蔽右键菜单 / 拖拽另存为（只作用于本页容器，不接管整个 document）
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const noCtx = (e: MouseEvent) => e.preventDefault()
    const noDrag = (e: DragEvent) => e.preventDefault()
    root.addEventListener('contextmenu', noCtx)
    root.addEventListener('dragstart', noDrag)
    return () => {
      root.removeEventListener('contextmenu', noCtx)
      root.removeEventListener('dragstart', noDrag)
    }
  }, [])

  return (
    <div ref={rootRef} style={{
      position: 'fixed', inset: 0, overflow: 'hidden',
      ['--bar-h' as string]: 'clamp(58px, 4.4vh, 78px)',
      background: 'radial-gradient(ellipse at 50% -10%, #14212e 0%, #0b1520 52%, #060c14 100%)',
      color: `rgba(${LINE},0.9)`,
    } as React.CSSProperties}>
      <style>{`
        @keyframes galBarIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes galBoardIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes galIn { from { opacity: 0; transform: scale(0.985); } to { opacity: 1; transform: none; } }
        @keyframes galBoxIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: none; } }
        .gal-dim { transition: color 0.22s ease; }
        .gal-dim:hover { color: rgba(${LINE},0.95) !important; }

        /* 基板 */
        .gal-board {
          position: relative; width: 100%; height: 100%;
          border-radius: 18px; padding: clamp(18px, 1.8vw, 30px);
          background:
            radial-gradient(ellipse at 16% -6%, rgba(30,64,90,0.28) 0%, transparent 55%),
            linear-gradient(154deg, rgba(18,42,62,0.42) 0%, rgba(10,24,38,0.5) 60%, rgba(8,20,34,0.52) 100%);
          backdrop-filter: blur(16px) saturate(1.12);
          WebkitBackdropFilter: blur(16px) saturate(1.12);
          border: 1px solid rgba(${LINE},0.22);
          box-shadow:
            0 0 90px -34px rgba(${CYAN},0.4),
            0 40px 90px -44px rgba(0,0,0,0.9),
            inset 0 1px 0 rgba(${LINE},0.22);
          display: flex;
          animation: galBoardIn 0.6s cubic-bezier(.2,.8,.3,1) both;
        }
        /* 基板四角刻线 */
        .gal-corner {
          position: absolute; width: 16px; height: 16px; pointer-events: none;
          border-color: rgba(${CYAN},0.5);
        }

        /* 卡片网格：每张图占一个固定卡片格，便于大量图片排布 */
        .gal-grid {
          display: grid; width: 100%; height: 100%; min-height: 0;
          grid-template-columns: repeat(auto-fill, minmax(clamp(190px, 12.5vw, 330px), 1fr));
          grid-auto-rows: max-content;
          gap: clamp(12px, 1vw, 18px);
          overflow-y: auto; overflow-x: hidden; align-content: start;
          padding-right: 4px;
        }
        .gal-grid::-webkit-scrollbar { width: 7px; }
        .gal-grid::-webkit-scrollbar-thumb { background: rgba(${CYAN},0.28); border-radius: 4px; }
        .gal-grid::-webkit-scrollbar-track { background: transparent; }

        /* 单张卡片 */
        .gal-item {
          position: relative; margin: 0; padding: 0; border: none; background: none;
          cursor: pointer; aspect-ratio: 3 / 2;
          animation: galIn 0.5s ease both;
        }
        .gal-frame {
          position: absolute; inset: 0; border-radius: 8px; overflow: hidden;
          border: 1px solid rgba(${LINE},0.26);
          box-shadow: 0 0 0 3px rgba(${LINE},0.03), 0 14px 34px -24px rgba(0,0,0,0.9);
          transition: box-shadow 0.32s ease, border-color 0.32s ease, transform 0.32s ease;
          background: rgba(4,12,20,0.6);
        }
        .gal-item:hover .gal-frame {
          border-color: rgba(${CYAN},0.6);
          box-shadow: 0 0 0 3px rgba(${CYAN},0.1), 0 0 34px -12px rgba(${CYAN},0.5), 0 18px 40px -24px rgba(0,0,0,0.95);
          transform: translateY(-2px);
        }
        .gal-img {
          width: 100%; height: 100%; display: block; object-fit: cover;
          -webkit-user-select: none; -moz-user-select: none; user-select: none;
          -webkit-user-drag: none; user-drag: none; -webkit-touch-callout: none;
        }
        /* 透明遮罩：拦截右键/长按直达图片 */
        .gal-shield { position: absolute; inset: 0; z-index: 2; background: transparent; }
        /* 悬停标题（无“查看大图”等提示文字） */
        .gal-cap {
          position: absolute; left: 0; right: 0; bottom: 0; z-index: 3;
          padding: 20px 12px 9px;
          background: linear-gradient(to top, rgba(2,8,14,0.85) 0%, rgba(2,8,14,0.3) 55%, transparent 100%);
          opacity: 0; transition: opacity 0.3s ease; pointer-events: none;
        }
        .gal-item:hover .gal-cap { opacity: 1; }
        .gal-cap-title {
          display: block; font-family: ${SERIF}; font-size: clamp(12px, 0.86vw, 15px);
          letter-spacing: 0.05em; color: #f2f8fd; text-shadow: 0 1px 6px rgba(0,0,0,0.8);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          text-align: right;
        }

        /* 大图查看器 */
        .lb-stage { position: absolute; inset: 0; overflow: hidden; cursor: grab; }
        .lb-stage.dragging { cursor: grabbing; }
        .lb-img {
          position: absolute; left: 50%; top: 50%; transform-origin: center center;
          will-change: transform; user-select: none;
          border-radius: 6px; border: 1px solid rgba(${LINE},0.25);
          box-shadow: 0 0 80px -20px rgba(${CYAN},0.3), 0 30px 80px -30px rgba(0,0,0,0.95);
          -webkit-user-select: none; -webkit-user-drag: none; -webkit-touch-callout: none;
        }
        .lb-bar {
          position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 3;
          display: flex; align-items: center; gap: 4px;
          padding: 7px 9px; border-radius: 12px;
          background: rgba(6,16,26,0.72); backdrop-filter: blur(14px);
          border: 1px solid rgba(${LINE},0.18);
          box-shadow: 0 0 40px -20px rgba(${CYAN},0.5), 0 18px 40px -22px rgba(0,0,0,0.9);
        }
        .lb-btn {
          min-width: 34px; height: 32px; padding: 0 9px; border-radius: 8px; cursor: pointer;
          background: transparent; border: 1px solid transparent; color: rgba(${LINE},0.8);
          font-family: ${MONO}; font-size: 13px; line-height: 1;
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          transition: all 0.2s ease;
        }
        .lb-btn:hover { background: rgba(${CYAN},0.12); border-color: rgba(${CYAN},0.4); color: #eaf6ff; }
        .lb-btn:disabled { opacity: 0.3; cursor: default; }
        .lb-btn:disabled:hover { background: transparent; border-color: transparent; color: rgba(${LINE},0.8); }
        .lb-sep { width: 1px; height: 20px; background: rgba(${LINE},0.18); margin: 0 4px; }
        .lb-pct {
          min-width: 52px; text-align: center; font-family: ${MONO}; font-size: 12px;
          letter-spacing: 0.04em; color: rgba(${CYAN},0.85);
        }
        .lb-top {
          position: absolute; top: 0; left: 0; right: 0; z-index: 3;
          display: flex; align-items: center; gap: 12px;
          padding: 16px clamp(20px, 3vw, 44px);
          background: linear-gradient(to bottom, rgba(2,8,14,0.8), transparent);
          pointer-events: none;
        }
        .lb-title {
          font-family: ${SERIF}; font-size: clamp(13px, 0.95vw, 16px); letter-spacing: 0.06em;
          color: #f2f8fd; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .lb-count { flex-shrink: 0; font-family: ${MONO}; font-size: clamp(10px, 0.7vw, 12.5px); letter-spacing: 0.14em; color: rgba(${LINE},0.5); }
        @media (prefers-reduced-motion: reduce) {
          .gal-board, .gal-item, .lb-img { animation: none !important; }
        }
      `}</style>

      {/* 顶栏 */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 'var(--bar-h)', zIndex: 20,
        display: 'flex', alignItems: 'center', gap: 'clamp(16px, 1.4vw, 26px)',
        padding: '0 clamp(24px, 4vw, 72px)',
        borderBottom: `1px solid rgba(${LINE},0.12)`, animation: 'galBarIn 0.5s ease both',
      }}>
        <button onClick={onExit} className="gal-dim" style={{
          background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          fontSize: 'clamp(11px, 0.76vw, 13.5px)', letterSpacing: '0.24em', color: `rgba(${LINE},0.55)`, padding: 0,
        }}>◂ 主页</button>
        <span style={{ width: 1, height: 16, background: `rgba(${LINE},0.2)` }} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(17px, 1.25vw, 22px)', fontWeight: 600, letterSpacing: '0.28em', textIndent: '0.28em', color: '#eef6fc' }}>画廊</span>
          <span style={{ fontFamily: MONO, fontSize: 'clamp(9px, 0.62vw, 11px)', letterSpacing: '0.34em', color: `rgba(${LINE},0.4)` }}>GALLERY</span>
        </div>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.2em', color: `rgba(${LINE},0.45)` }}>{items.length} 幅</span>
      </div>

      {/* 舞台：大基板 */}
      <div style={{
        position: 'absolute', top: 'var(--bar-h)', left: 0, right: 0, bottom: 0,
        padding: 'clamp(24px, 3.4vh, 46px) clamp(24px, 4vw, 72px) clamp(28px, 4vh, 52px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ width: '100%', maxWidth: 'min(2400px, 96vw)', height: '100%', maxHeight: '100%' }}>
          <div className="gal-board">
            {/* 四角刻线 */}
            {([
              { top: 9, left: 9, bt: 1, bl: 1 }, { top: 9, right: 9, bt: 1, br: 1 },
              { bottom: 9, left: 9, bb: 1, bl: 1 }, { bottom: 9, right: 9, bb: 1, br: 1 },
            ] as { top?: number; left?: number; right?: number; bottom?: number; bt?: number; bb?: number; bl?: number; br?: number }[]).map((c, i) => (
              <span key={i} className="gal-corner" style={{
                top: c.top, left: c.left, right: c.right, bottom: c.bottom,
                borderTop: c.bt ? `1px solid rgba(${CYAN},0.5)` : undefined,
                borderBottom: c.bb ? `1px solid rgba(${CYAN},0.5)` : undefined,
                borderLeft: c.bl ? `1px solid rgba(${CYAN},0.5)` : undefined,
                borderRight: c.br ? `1px solid rgba(${CYAN},0.5)` : undefined,
              }} />
            ))}

            {items.length === 0 ? (
              <div style={{
                margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center',
              }}>
                <svg width="56" height="56" viewBox="0 0 48 48" fill="none" stroke={`rgba(${LINE},0.25)`} strokeWidth="1.2" strokeLinejoin="round">
                  <rect x="8" y="11" width="32" height="24" rx="2" />
                  <circle cx="17" cy="19" r="2.6" />
                  <path d="M10 31 L19 23 L26 29 L32 24 L38 30" />
                </svg>
                <span style={{ fontFamily: SERIF, fontSize: 'clamp(14px, 1vw, 17px)', letterSpacing: '0.14em', color: `rgba(${LINE},0.42)` }}>
                  {loading ? '读取中…' : failed ? '画廊接口暂不可用' : '画廊暂无作品'}
                </span>
                <span style={{ fontFamily: MONO, fontSize: 'clamp(9.5px, 0.62vw, 11px)', letterSpacing: '0.18em', color: `rgba(${LINE},0.26)` }}>
                  {failed ? '/api/gallery' : '等待收录第一幅作品'}
                </span>
              </div>
            ) : (
              <div className="gal-grid">
                {items.map((a, i) => (
                  <button key={a.id} className="gal-item" onClick={() => setView(a)}
                    style={{ animationDelay: `${0.05 + i * 0.05}s` }}>
                    <div className="gal-frame">
                      <img className="gal-img" src={a.thumb_url || a.image_url} alt={a.title} draggable={false} loading="lazy" />
                      <div className="gal-shield" />
                      <span className="gal-cap">
                        <span className="gal-cap-title">{a.title}</span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 大图查看器 */}
      {view && (() => {
        const idx = items.findIndex(x => x.id === view.id)
        const go = (d: number) => { const n = (idx + d + items.length) % items.length; setView(items[n]) }
        return <Lightbox item={view} index={idx < 0 ? 0 : idx} total={items.length}
          onClose={() => setView(null)} onPrev={() => go(-1)} onNext={() => go(1)} />
      })()}
    </div>
  )
}
