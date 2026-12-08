import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchDocs, fetchKeywords, type ArchiveDoc, type KeywordCount } from '../library/archiveData'
import { BASE, CYAN, LINE, MONO, SERIF } from './library/theme'
import { LIBRARY_CSS } from './library/styles'
import GlassPanel from './library/GlassPanel'
import ReaderView from './library/ReaderView'

// ══════════════════════════════════════════════════════════
// 大书库 —— 左右两块 3D 悬板
//   左板：关键字索引（筛选）  右板：文章列表（内容为主）
//   3D：透视 + 倾角 + 厚度层 + 随光标视差，文字保持清晰可交互。
//   语言：发丝分隔线、等宽小字、衬线标题、单一青色强调。
//   样式见 ./library/styles.ts，两块板的公共壳见 ./library/GlassPanel.tsx。
// ══════════════════════════════════════════════════════════

/** 文件图标（细线折角纸张） */
function FileIcon({ color, size = 30 }: { color: string; size?: number }) {
  const w = size
  const h = Math.round(size * 1.18)
  return (
    <svg width={w} height={h} viewBox="0 0 14 16" fill="none" style={{ flexShrink: 0 }}>
      <path d="M1.5 1.5H8.5L12.5 5.5V14.5H1.5Z" stroke={color} strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M8.5 1.5V5.5H12.5" stroke={color} strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M3.5 9H10.5M3.5 11.5H8" stroke={color} strokeWidth="0.7" opacity="0.6" />
    </svg>
  )
}

export default function LibraryPage({ onExit }: { onExit?: () => void }) {
  const [activeKeyword, setActiveKeyword] = useState<string | null>(null)
  const [selectedDoc, setSelectedDoc] = useState<number | null>(null)
  const [openDoc, setOpenDoc] = useState<ArchiveDoc | null>(null)
  const [docs, setDocs] = useState<ArchiveDoc[]>([])
  const [totalDocs, setTotalDocs] = useState(0)
  const [kwIndex, setKwIndex] = useState<KeywordCount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const leftXRef = useRef<HTMLDivElement>(null)
  const leftYRef = useRef<HTMLDivElement>(null)
  const rightXRef = useRef<HTMLDivElement>(null)
  const rightYRef = useRef<HTMLDivElement>(null)
  const cur = useRef({ lx: BASE.x, ly: BASE.y, rx: BASE.x, ry: -BASE.y })
  const tgt = useRef({ lx: BASE.x, ly: BASE.y, rx: BASE.x, ry: -BASE.y })
  // 深链 ?doc=史·023 → 打开对应文章；只消费一次，避免用户返回列表后被拽回
  const pendingDoc = useRef<string | null>(searchParams.get('doc'))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // 由内到外逐层关闭：阅读视图 → 关键字筛选 → 返回主页
      if (openDoc) setOpenDoc(null)
      else if (activeKeyword) setActiveKeyword(null)
      else onExit?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openDoc, activeKeyword, onExit])

  // 光标视差：两板反向微摆，制造纵深
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const onMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      tgt.current = {
        lx: BASE.x - ny * 3, ly: BASE.y + nx * 6,
        rx: BASE.x - ny * 3, ry: -BASE.y + nx * 6,
      }
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  useEffect(() => {
    let raf = 0
    const loop = () => {
      const c = cur.current, t = tgt.current
      c.lx += (t.lx - c.lx) * 0.07
      c.ly += (t.ly - c.ly) * 0.07
      c.rx += (t.rx - c.rx) * 0.07
      c.ry += (t.ry - c.ry) * 0.07
      // 两轴分别写到嵌套的两层，避免同一元素复合 3D 变换导致命中错位
      if (leftXRef.current) leftXRef.current.style.transform = `rotateX(${c.lx.toFixed(3)}deg)`
      if (leftYRef.current) leftYRef.current.style.transform = `rotateY(${c.ly.toFixed(3)}deg)`
      if (rightXRef.current) rightXRef.current.style.transform = `rotateX(${c.rx.toFixed(3)}deg)`
      if (rightYRef.current) rightYRef.current.style.transform = `rotateY(${c.ry.toFixed(3)}deg)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 关键字索引只随全量变化，挂载时取一次
  useEffect(() => {
    fetchKeywords().then(setKwIndex).catch(() => {})
  }, [])

  // 文章列表：切换关键字时重新拉取；未筛选时顺带记录全量总数
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    fetchDocs(activeKeyword ?? undefined)
      .then(ds => {
        if (!alive) return
        setDocs(ds)
        if (activeKeyword === null) setTotalDocs(ds.length)
      })
      .catch(e => { if (alive) { setDocs([]); setError(e.message) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [activeKeyword])

  // 深链打开：文档列表就绪后，按编号打开目标文章并清除 URL 参数
  useEffect(() => {
    const code = pendingDoc.current
    if (!code || docs.length === 0) return
    const hit = docs.find(d => d.code === code)
    if (hit) {
      setSelectedDoc(hit.id)
      setOpenDoc(hit)
    }
    pendingDoc.current = null
    if (searchParams.has('doc')) {
      const next = new URLSearchParams(searchParams)
      next.delete('doc')
      setSearchParams(next, { replace: true })
    }
  }, [docs, searchParams, setSearchParams])

  return (
    <div style={{
      position: 'fixed', inset: 0, overflow: 'hidden',
      ['--bar-h' as string]: 'clamp(58px, 4.4vh, 78px)',
      background: 'radial-gradient(ellipse at 50% -10%, #14212e 0%, #0b1520 52%, #060c14 100%)',
      color: `rgba(${LINE},0.9)`,
    } as React.CSSProperties}>
      <style>{LIBRARY_CSS}</style>
      {/* ── 顶栏 ── */}
      <div className="lib-bar" style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 'var(--bar-h)', zIndex: 20,
        display: 'flex', alignItems: 'center', gap: 'clamp(16px, 1.4vw, 26px)',
        padding: '0 clamp(24px, 4vw, 72px)',
        borderBottom: `1px solid rgba(${LINE},0.12)`, animation: 'libBarIn 0.5s ease both',
      }}>
        <button onClick={onExit} className="lib-dim" style={{
          background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          fontSize: 'clamp(11px, 0.76vw, 13.5px)', letterSpacing: '0.24em', color: `rgba(${LINE},0.55)`, padding: 0,
        }}>◂ 主页</button>

        <span style={{ width: 1, height: 16, background: `rgba(${LINE},0.2)` }} />

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(17px, 1.25vw, 22px)', fontWeight: 600, letterSpacing: '0.28em', textIndent: '0.28em', color: '#eef6fc' }}>
            大书库
          </span>
          <span style={{ fontFamily: MONO, fontSize: 'clamp(9px, 0.62vw, 11px)', letterSpacing: '0.34em', color: `rgba(${LINE},0.4)` }}>
            GRAND ARCHIVE
          </span>
        </div>

        <span style={{ flex: 1 }} />

        {activeKeyword && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 8 }}>
            <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.2em', color: `rgba(${LINE},0.4)` }}>关键字</span>
            <span style={{ fontSize: 'clamp(12px, 0.86vw, 15px)', letterSpacing: '0.06em', color: `rgb(${CYAN})` }}>{activeKeyword}</span>
            <span className="lib-dim" onClick={() => setActiveKeyword(null)}
              style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.18em', color: `rgba(${LINE},0.45)`, cursor: 'pointer' }}>清除</span>
          </span>
        )}
      </div>

      {/* ── 两块 3D 悬板 ── */}
      <div className="lib-persp" style={{
        position: 'absolute', top: 'var(--bar-h)', left: 0, right: 0, bottom: 0,
        padding: 'clamp(26px, 4vh, 52px) clamp(22px, 4vw, 72px)',
        perspective: '2400px', perspectiveOrigin: '50% 46%',
        display: 'flex', alignItems: 'center',
      }}>
        <div className="lib-stage" style={{
          width: '100%', height: '100%', maxWidth: 'min(2280px, 94vw)', maxHeight: 980, margin: '0 auto',
          display: 'flex', gap: 'clamp(22px, 1.8vw, 36px)', alignItems: 'stretch',
        }}>

          {/* 左板：关键字 */}
          <GlassPanel refX={leftXRef} refY={leftYRef} angleY={BASE.y} style={{ width: 'clamp(214px, 13vw, 300px)', flexShrink: 0 }}>
            <div style={{ padding: 'clamp(20px, 1.6vw, 30px)', height: '100%', display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.3em', color: `rgba(${LINE},0.62)`, marginBottom: 'clamp(14px, 1.4vh, 22px)' }}>
                关键字
              </div>

              <div className="lib-feed" style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
                <div
                  className="lib-dim lib-kwrow"
                  onClick={() => { setActiveKeyword(null); setOpenDoc(null) }}
                  style={{ color: activeKeyword === null ? '#ffffff' : `rgba(${LINE},0.78)` }}
                >
                  <span className="lib-kwrow-name">全部</span>
                  <span className="lib-kwrow-count" style={{ color: `rgba(${CYAN},${activeKeyword === null ? 0.85 : 0.32})` }}>{totalDocs}</span>
                </div>

                {kwIndex.map(k => {
                  const active = activeKeyword === k.name
                  return (
                    <div
                      key={k.name}
                      className="lib-kw lib-kwrow"
                      onClick={() => { setActiveKeyword(active ? null : k.name); setOpenDoc(null) }}
                      style={{ color: active ? `rgb(${CYAN})` : `rgba(${LINE},0.78)` }}
                    >
                      <span className="lib-kwrow-name">{k.name}</span>
                      <span className="lib-kwrow-count" style={{ color: `rgba(${LINE},0.5)` }}>{k.count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </GlassPanel>

          {/* 右板：文件列表 ↔ 阅读页（同一面板内切换） */}
          <GlassPanel refX={rightXRef} refY={rightYRef} angleY={-BASE.y} style={{ flex: 1, minWidth: 0 }}>
            <div style={{ padding: 'clamp(20px, 1.6vw, 30px)', height: '100%', display: 'flex', flexDirection: 'column' }}>
              {openDoc ? (
                <ReaderView
                  doc={openDoc}
                  onBack={() => setOpenDoc(null)}
                  onKeyword={k => { setActiveKeyword(k); setOpenDoc(null) }}
                />
              ) : (
                <>
                  {/* 路径栏 */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 'clamp(14px, 1.4vh, 22px)', flexShrink: 0 }}>
                    <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.3em', color: `rgba(${LINE},0.62)` }}>文章</span>
                    <span style={{ width: 1, height: 12, background: `rgba(${LINE},0.2)` }} />
                    <span style={{ fontFamily: MONO, fontSize: 'clamp(10.5px, 0.74vw, 13px)', letterSpacing: '0.06em', color: `rgba(${LINE},0.72)` }}>
                      / 大书库{activeKeyword ? ` / ${activeKeyword}` : ''}
                    </span>
                    <span style={{ flex: 1, height: 1, background: `rgba(${LINE},0.1)` }} />
                    <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.2em', color: `rgba(${LINE},0.58)` }}>{docs.length} 个文件</span>
                  </div>

                  {/* 图标视图：横向排列、自动换行 */}
                  <div className="lib-feed" style={{ flex: 1, overflowY: 'auto', paddingRight: 8 }}>
                    <div className="lib-grid">
                      {docs.map((d, i) => {
                        const sel = selectedDoc === d.id
                        return (
                          <div
                            key={d.id}
                            className={`lib-tile lib-fade${sel ? ' sel' : ''}`}
                            onClick={() => { setSelectedDoc(d.id); setOpenDoc(d) }}
                            title="点击阅读"
                            style={{ animation: `libFade 0.4s ${0.02 + (i % 12) * 0.025}s ease both` }}
                          >
                            <FileIcon size={34} color={sel ? `rgb(${CYAN})` : `rgba(${LINE},0.78)`} />

                            <span className="lib-title" style={{ color: sel ? '#ffffff' : `rgba(${LINE},0.96)` }}>
                              {d.title}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {docs.length === 0 && (
                      <div style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        gap: 10, minHeight: 220,
                        fontFamily: MONO, fontSize: 'clamp(11px, 0.76vw, 13.5px)', letterSpacing: '0.2em',
                        color: `rgba(${LINE},0.34)`,
                      }}>
                        <span>{loading ? '读取中…' : error ? '读取失败' : activeKeyword ? '该关键字下暂无文章' : '库中暂无文章'}</span>
                        <span style={{ fontSize: 'clamp(9.5px, 0.62vw, 11px)', letterSpacing: '0.16em', color: `rgba(${LINE},0.22)` }}>
                          {error ? error : activeKeyword ? '清除筛选以查看全部' : 'POST /api/archive-docs 写入第一篇'}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </GlassPanel>
        </div>
      </div>
    </div>
  )
}
