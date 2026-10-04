import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchDocs, fetchKeywords, type ArchiveDoc, type KeywordCount } from '../library/archiveData'

// ══════════════════════════════════════════════════════════
// 大书库 —— 左右两块 3D 悬板
//   左板：关键字索引（筛选）  右板：文章列表（内容为主）
//   3D：透视 + 倾角 + 厚度层 + 随光标视差，文字保持清晰可交互。
//   语言：发丝分隔线、等宽小字、衬线标题、单一青色强调。
// ══════════════════════════════════════════════════════════

const LINE = '206,222,234'
const CYAN = '103,232,249'
const MONO = 'Consolas, "SF Mono", monospace'
const SERIF = '"Noto Serif SC", "SimSun", serif'

/** 面板基准姿态：两板向内微对开（书页感） */
const BASE = { x: 2.5, y: 7 }

/** 四角发丝刻线 */
const TICKS: {
  top?: number; left?: number; right?: number; bottom?: number
  bt?: boolean; bb?: boolean; bl?: boolean; br?: boolean
}[] = [
  { top: 7, left: 7, bt: true, bl: true },
  { top: 7, right: 7, bt: true, br: true },
  { bottom: 7, left: 7, bb: true, bl: true },
  { bottom: 7, right: 7, bb: true, br: true },
]

/** 3D 玻璃板：厚度层 + 玻璃面 + 四角刻线，内容层保持可命中。
 *
 *  命中测试注意：Chromium 对「同一元素上复合的 rotateX+rotateY」命中测试会错位，
 *  导致面板顶部出现点击盲区。因此把两轴拆到两层嵌套元素上（外层 rotateX、
 *  内层 rotateY），各只含单一旋转 —— 实测命中恢复正常，观感不变。 */
function GlassPanel({ refX, refY, angleY, style, children }: {
  refX: React.Ref<HTMLDivElement>
  refY: React.Ref<HTMLDivElement>
  angleY: number
  style: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <div
      ref={refX}
      style={{ position: 'relative', transform: `rotateX(${BASE.x}deg)`, willChange: 'transform', ...style }}
    >
      <div
        ref={refY}
        style={{ position: 'relative', height: '100%', transform: `rotateY(${angleY}deg)`, willChange: 'transform' }}
      >
        <Decorations />
        {/* 内容层（不带 Z 变换，保证可命中） */}
        <div style={{ position: 'relative', height: '100%' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

/** 玻璃板的纯装饰层（全部 pointer-events:none） */
function Decorations() {
  return (
    <>
      {/* 厚度层：只留一圈边缘感，避免整体叠成一坨实色 */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 6,
        background: 'linear-gradient(160deg, rgba(10,24,38,0.34), rgba(5,14,24,0.28))',
        border: `1px solid rgba(${LINE},0.12)`,
        transform: 'translate(5px, 6px)',
        pointerEvents: 'none',
      }} />

      {/* 玻璃面 */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 6,
        background: 'linear-gradient(152deg, rgba(30,64,90,0.18) 0%, rgba(16,40,60,0.2) 58%, rgba(11,28,46,0.24) 100%)',
        backdropFilter: 'blur(14px) saturate(1.16)',
        WebkitBackdropFilter: 'blur(14px) saturate(1.16)',
        border: `1px solid rgba(${LINE},0.28)`,
        boxShadow: `
          inset 0 1px 0 rgba(${LINE},0.32),
          inset 0 -1px 0 rgba(0,0,0,0.22),
          0 26px 60px -30px rgba(0,0,0,0.8),
          0 0 70px -28px rgba(${CYAN},0.32)
        `,
        pointerEvents: 'none',
      }} />

      {/* 左缘厚度棱 */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0, width: 2,
        background: `linear-gradient(180deg, rgba(${LINE},0.26), rgba(${LINE},0.05))`,
        pointerEvents: 'none',
      }} />

      {/* 顶面高光 */}
      <div style={{
        position: 'absolute', top: 0, left: '12%', right: '12%', height: 1,
        background: `linear-gradient(90deg, transparent, rgba(${LINE},0.5), transparent)`,
        pointerEvents: 'none',
      }} />

      {/* 四角刻线 */}
      {TICKS.map((c, i) => (
        <span key={i} style={{
          position: 'absolute', width: 13, height: 13,
          top: c.top, left: c.left, right: c.right, bottom: c.bottom,
          borderTop: c.bt ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderBottom: c.bb ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderLeft: c.bl ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderRight: c.br ? `1px solid rgba(${CYAN},0.45)` : undefined,
          pointerEvents: 'none',
        }} />
      ))}
    </>
  )
}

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

/** 结构化正文：分组的卡片式清单（编制表/规格表）
 *  "## 分组标题" 起分组，"# 卡片标题" 起卡片，"标签：值" 作条目，"总计：X" 作徽标 */
interface DataEntry { label: string; value: string }
interface DataCard { title: string; badge?: string; entries: DataEntry[]; featured?: boolean }
interface DataSection { title: string; cards: DataCard[] }

/** 判断正文是否为卡片式结构（含 "# " 标题行） */
function hasCards(content: string): boolean {
  return /(^|\n)#\s/.test(content || '')
}

/** 解析正文为分组卡片 */
function parseSections(content: string): { sections: DataSection[]; bare: DataCard[] } {
  const blocks = (content || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const sections: DataSection[] = []
  const bare: DataCard[] = []
  let cur: DataSection | null = null

  const parseCard = (block: string, featured: boolean): DataCard => {
    const lines = block.split('\n').map(s => s.trim()).filter(Boolean)
    let rest = lines, title = ''
    if (lines[0].startsWith('#') && !lines[0].startsWith('##')) { title = lines[0].replace(/^#\s*/, ''); rest = lines.slice(1) }
    const entries: DataEntry[] = []
    let badge: string | undefined
    for (const ln of rest) {
      // 编号行（注记条目）整行为正文
      if (/^\d+[.、)]/.test(ln)) { entries.push({ label: '', value: ln }); continue }
      const m = ln.match(/^([^：:]{1,40})[：:]\s*(.*)$/)
      if (!m) { entries.push({ label: '', value: ln }); continue }
      const label = m[1].trim(), value = m[2].trim()
      if (/^(总计|合计)$/.test(label)) { badge = value; continue }
      // 过长的「标签」实为整句，整行显示
      if (label.length > 16) { entries.push({ label: '', value: ln }); continue }
      entries.push({ label, value })
    }
    return { title, badge, entries, featured }
  }

  for (const block of blocks) {
    if (block.startsWith('##')) {
      cur = { title: block.replace(/^##\s*/, ''), cards: [] }
      sections.push(cur)
      continue
    }
    const head = block.split('\n')[0].replace(/^#\s*/, '').trim()
    const card = parseCard(block, /总部$/.test(head) || /^注\s*\d/.test(head))
    if (cur) cur.cards.push(card); else bare.push(card)
  }
  return { sections, bare }
}

/** 分组卡片渲染 */
function CardBlocks({ content }: { content: string }) {
  const { sections, bare } = parseSections(content)

  const renderCard = (c: DataCard, i: number) => (
    <section key={i} className={`data-card${c.featured ? ' data-card--wide' : ''}`}>
      <header className="data-card-head">
        <span className="data-card-title">{c.title}</span>
        {c.badge && <span className="data-card-badge">{c.badge}</span>}
      </header>
      <div className="data-card-body">
        {c.entries.map((e, j) => (
          e.label
            ? <div key={j} className="data-row">
                <span className="data-k">{e.label}</span>
                <span className="data-v">{e.value || '—'}</span>
              </div>
            : <div key={j} className="data-full">{e.value}</div>
        ))}
      </div>
    </section>
  )

  return (
    <>
      {sections.map((sec, si) => {
        const hasFeatured = sec.cards.some(c => c.featured)
        return (
          <div key={si} className="data-section">
            <div className="data-section-head">{sec.title}</div>
            <div className={`data-grid${hasFeatured ? ' data-grid--command' : ''}`}>{sec.cards.map(renderCard)}</div>
          </div>
        )
      })}
      {bare.length > 0 && <div className="data-grid">{bare.map(renderCard)}</div>}
    </>
  )
}

/** 阅读页：占据右侧主面板的内容区（非浮层），顶部带返回 */
function ReaderView({ doc, onBack, onKeyword }: {
  doc: ArchiveDoc; onBack: () => void; onKeyword: (k: string) => void
}) {
  // 正文按空行切段渲染；含 "# " 标题时走卡片式渲染
  const paras = (doc.content || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const cards = hasCards(doc.content || '')

  return (
    <div
      className="lib-fade"
      style={{ height: '100%', display: 'flex', flexDirection: 'column', animation: 'libFade 0.35s ease both' }}
    >
      {/* 头栏：返回 + 编号 */}
      <div style={{
        flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12,
        paddingBottom: 'clamp(12px, 1.2vh, 18px)', marginBottom: 'clamp(4px, 0.6vh, 10px)',
        borderBottom: `1px solid rgba(${LINE},0.14)`,
      }}>
        <button onClick={onBack} className="lib-dim" style={{
          background: 'none', border: 'none', cursor: 'pointer', fontFamily: MONO,
          fontSize: 'clamp(10.5px, 0.74vw, 13px)', letterSpacing: '0.22em', color: `rgba(${LINE},0.6)`, padding: 0,
        }}>◂ 返回文章列表</button>
        <span style={{ width: 1, height: 12, background: `rgba(${LINE},0.2)` }} />
        <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.16em', color: `rgba(${LINE},0.4)` }}>{doc.code}</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: MONO, fontSize: 'clamp(9.5px, 0.62vw, 11px)', letterSpacing: '0.18em', color: `rgba(${LINE},0.3)` }}>ESC 返回</span>
      </div>

      {/* 正文 */}
      <div className="lib-feed" style={{ flex: 1, overflowY: 'auto', paddingRight: 10 }}>
        <h2 style={{
          margin: 0, fontFamily: SERIF, fontSize: 'clamp(21px, 1.6vw, 29px)', fontWeight: 600,
          letterSpacing: '0.06em', lineHeight: 1.4, color: '#eef6fc',
        }}>{doc.title}</h2>

        {/* 关键字 */}
        {doc.keywords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 14, marginBottom: 6 }}>
            {doc.keywords.map(k => (
              <span key={k} className="lib-kw" onClick={() => onKeyword(k)}
                style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.08em', cursor: 'pointer', color: `rgba(${CYAN},0.6)` }}>{k}</span>
            ))}
          </div>
        )}

        <div style={{ height: 1, margin: '16px 0 22px', background: `linear-gradient(90deg, rgba(${LINE},0.28), rgba(${LINE},0.04))` }} />

        {paras.length === 0 ? (
          <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.16em', color: `rgba(${LINE},0.3)` }}>（本文暂无正文）</div>
        ) : cards ? (
          <CardBlocks content={doc.content} />
        ) : paras.map((p, i) => {
          // 散文正文中的 "## 标题" 行渲染为小节标题
          const h = p.match(/^#{1,3}\s+(.+)$/)
          if (h) return (
            <h3 key={i} style={{
              margin: i === 0 ? 0 : '1.9em 0 0',
              fontFamily: SERIF, fontSize: 'clamp(16px, 1.15vw, 20px)', fontWeight: 600,
              letterSpacing: '0.08em', lineHeight: 1.5, color: '#e6f1fa',
            }}>{h[1]}</h3>
          )
          return (
            <p key={i} style={{
              margin: i === 0 ? 0 : '1.1em 0 0',
              fontFamily: SERIF, fontSize: 'clamp(13.5px, 0.98vw, 16.5px)', lineHeight: 2.05,
              letterSpacing: '0.03em', color: `rgba(${LINE},0.82)`, whiteSpace: 'pre-wrap',
            }}>{p}</p>
          )
        })}
      </div>
    </div>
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
      <style>{`
        @keyframes libFade { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
        @keyframes libBarIn { from { opacity: 0; } to { opacity: 1; } }
        .lib-dim { transition: color 0.22s ease; }
        .lib-dim:hover { color: rgba(${LINE},0.95) !important; }
        .lib-kw { transition: color 0.22s ease; }
        .lib-kw:hover { color: rgba(${CYAN},0.95) !important; }
        /* 图标视图：图标横向排列、自动换行；尺寸随视口缩放，避免 2K 下过小 */
        .lib-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(clamp(158px, 9.5vw, 232px), 1fr));
          gap: clamp(6px, 0.5vw, 12px);
          /* 从左上角开始排列 */
          align-content: start;
        }
        .lib-tile {
          position: relative; display: flex; flex-direction: column; align-items: center;
          gap: clamp(9px, 0.7vw, 13px);
          padding: clamp(16px, 1.3vw, 26px) 10px clamp(13px, 1.1vw, 20px);
          cursor: default; border-radius: 4px;
          border: 1px solid transparent;
          transition: background 0.16s ease, border-color 0.16s ease;
        }
        .lib-tile:hover { background: rgba(${LINE},0.05); border-color: rgba(${LINE},0.14); }
        .lib-tile.sel { background: rgba(${CYAN},0.09); border-color: rgba(${CYAN},0.4); }
        .lib-title {
          font-family: ${SERIF}; font-size: clamp(12.5px, 0.92vw, 16px); letter-spacing: 0.03em; line-height: 1.4;
          text-align: center; width: 100%;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          overflow: hidden; word-break: break-word;
        }
        .lib-tile svg { width: clamp(30px, 2.1vw, 42px); height: auto; }
        /* 左板关键字行 */
        .lib-kwrow { display: flex; align-items: baseline; justify-content: space-between; padding: clamp(7px, 0.6vh, 10px) 0; cursor: pointer; border-bottom: 1px solid rgba(${LINE},0.08); }
        .lib-kwrow-name { font-size: clamp(12.5px, 0.9vw, 15.5px); letter-spacing: 0.06em; }
        .lib-kwrow-count { font-family: ${MONO}; font-size: clamp(9.5px, 0.68vw, 12px); }
        /* 卡片式数据版面（编制表 / 规格表） */
        .data-section + .data-section { margin-top: clamp(22px, 2.2vw, 34px); }
        .data-section-head {
          display: flex; align-items: center; gap: 12px;
          font-family: ${MONO}; font-size: clamp(10.5px, 0.76vw, 13px);
          letter-spacing: 0.24em; color: rgba(${CYAN},0.8);
          margin-bottom: clamp(10px, 1vw, 16px);
        }
        .data-section-head::after {
          content: ''; flex: 1; height: 1px;
          background: linear-gradient(90deg, rgba(${CYAN},0.35), rgba(${LINE},0.04));
        }
        .data-grid {
          display: grid; gap: clamp(10px, 1vw, 16px);
          grid-template-columns: repeat(auto-fill, minmax(clamp(260px, 22vw, 340px), 1fr));
          align-items: start;
        }
        .data-card {
          border: 1px solid rgba(${LINE},0.14); border-radius: 10px;
          background: linear-gradient(158deg, rgba(${LINE},0.045), rgba(${LINE},0.015));
          overflow: hidden;
        }
        /* 三级指挥机关：更宽的三列，带青色强调线 */
        .data-grid--command { grid-template-columns: repeat(auto-fit, minmax(clamp(340px, 30vw, 460px), 1fr)); }
        .data-card--wide {
          border-color: rgba(${CYAN},0.3);
          box-shadow: 0 0 30px -18px rgba(${CYAN},0.5);
        }
        .data-card--wide .data-card-head { background: rgba(${CYAN},0.09); }
        .data-card-head {
          display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
          padding: 11px 15px; border-bottom: 1px solid rgba(${LINE},0.12);
          background: rgba(${CYAN},0.05);
        }
        .data-card-title {
          font-family: ${SERIF}; font-size: clamp(14px, 0.98vw, 16.5px); font-weight: 600;
          letter-spacing: 0.06em; color: #eef6fc;
        }
        .data-card-badge {
          flex-shrink: 0; font-family: ${MONO}; font-size: clamp(10px, 0.72vw, 12.5px);
          letter-spacing: 0.04em; color: rgba(${CYAN},0.95);
          border: 1px solid rgba(${CYAN},0.3); border-radius: 999px; padding: 2px 9px;
          white-space: nowrap;
        }
        .data-card-body { padding: 8px 15px 12px; }
        .data-row {
          display: flex; gap: 14px; align-items: baseline;
          padding: 5px 0; border-bottom: 1px dashed rgba(${LINE},0.06);
        }
        .data-row:last-child { border-bottom: none; }
        .data-k {
          flex: 0 0 auto; width: 10em; box-sizing: border-box;
          font-family: ${SERIF}; font-size: clamp(12px, 0.84vw, 14px);
          letter-spacing: 0.02em; color: rgba(${LINE},0.52);
        }
        .data-v {
          flex: 1; min-width: 0; word-break: break-word;
          font-family: ${MONO}; font-size: clamp(11.5px, 0.8vw, 13px);
          letter-spacing: 0.01em; color: rgba(${LINE},0.9);
        }
        .data-full {
          padding: 5px 0; border-bottom: 1px dashed rgba(${LINE},0.06);
          font-family: ${SERIF}; font-size: clamp(12px, 0.84vw, 14px); line-height: 1.85;
          letter-spacing: 0.02em; color: rgba(${LINE},0.72);
        }
        .data-full:last-child { border-bottom: none; }
        /* 行的负边距会让内容略宽于容器，禁止横向滚动以免出现横向滚动条 */
        .lib-feed { overflow-x: hidden; }
        .lib-feed::-webkit-scrollbar { width: 6px; }
        .lib-feed::-webkit-scrollbar-thumb { background: rgba(${CYAN},0.22); border-radius: 3px; }
        .lib-feed::-webkit-scrollbar-track { background: transparent; }
        @media (max-width: 980px) {
          .lib-persp { overflow-y: auto; align-items: flex-start !important; }
          .lib-stage { flex-direction: column !important; gap: 18px !important; height: auto !important; max-height: none !important; }
          .lib-stage > div { width: 100% !important; }
          .lib-feed { overflow-y: visible !important; }
        }
        @media (prefers-reduced-motion: reduce) { .lib-fade, .lib-bar { animation: none !important; } }
      `}</style>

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
