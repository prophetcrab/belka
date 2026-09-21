import { useState, useEffect, useRef } from 'react'

interface SpeciesStat { label: string; value: string; wide?: boolean }
interface SpeciesSectionItem { label: string; body: string }
interface SpeciesSection {
  title: string
  body?: string
  intro?: string
  items?: SpeciesSectionItem[]
  /** chips: 条目渲染为可点选的术式卡（点击查看描述）；accordion: 条目渲染为可展开的手风琴行 */
  layout?: 'accordion' | 'chips'
}
interface SpeciesData {
  stats?: SpeciesStat[]
  sections?: SpeciesSection[]
}
interface SpeciesEntry {
  id: number
  title: string
  content: string | null
  data?: SpeciesData | string | null
}

/** 解析 data 字段（API 返回 TEXT，需手动 JSON.parse） */
function parseData(entry: SpeciesEntry): SpeciesData | null {
  if (!entry.data) return null
  if (typeof entry.data === 'object') return entry.data as SpeciesData
  try { return JSON.parse(entry.data as string) } catch { return null }
}

// ══════════════════════════════════════════════
// 属性资料格（可交互：悬停发光抬升）
// ══════════════════════════════════════════════
function StatGrid({ stats }: { stats: SpeciesStat[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
      {stats.map((s, i) => (
        <div
          key={s.label}
          onMouseEnter={() => setHovered(i)}
          onMouseLeave={() => setHovered(null)}
          className="rounded-lg transition-all duration-300"
          style={{
            padding: '10px 14px', cursor: 'default',
            gridColumn: s.wide ? '1 / -1' : undefined,
            background: hovered === i ? 'rgba(6,182,212,0.14)' : 'rgba(6,182,212,0.04)',
            border: hovered === i ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.1)',
            boxShadow: hovered === i ? '0 0 20px -6px rgba(6,182,212,0.35)' : 'none',
            transform: hovered === i ? 'translateY(-2px)' : 'none',
          }}
        >
          <div style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.7)', letterSpacing: '0.08em', marginBottom: 4 }}>
            {s.label}
          </div>
          <div style={{ fontSize: 14, color: 'rgba(220,242,255,0.9)', lineHeight: 1.6 }}>
            {s.value}
          </div>
        </div>
      ))}
    </div>
  )
}

// ══════════════════════════════════════════════
// 条目区段标题
// ══════════════════════════════════════════════
function SectionHeader({ title }: { title: string }) {
  return (
    <h3 style={{
      fontSize: 17, fontWeight: 600, letterSpacing: '0.1em',
      color: 'rgba(6,182,212,0.85)', marginBottom: 12,
      paddingLeft: 12, borderLeft: '2px solid rgba(6,182,212,0.5)',
    }}>
      {title}
    </h3>
  )
}

// ══════════════════════════════════════════════
// 手风琴条目（可交互：点击展开/收起）
// ══════════════════════════════════════════════
function AccordionItems({ items, baseKey }: { items: SpeciesSectionItem[]; baseKey: string }) {
  const [openSet, setOpenSet] = useState<Set<number>>(new Set())
  const toggle = (i: number) => {
    setOpenSet(prev => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i); else next.add(i)
      return next
    })
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((it, i) => {
        const open = openSet.has(i)
        return (
          <div key={`${baseKey}-${i}`} className="rounded-lg transition-all" style={{
            background: open ? 'rgba(6,182,212,0.07)' : 'rgba(6,182,212,0.03)',
            border: open ? '1px solid rgba(6,182,212,0.3)' : '1px solid rgba(6,182,212,0.08)',
            overflow: 'hidden',
          }}>
            <div
              onClick={() => toggle(i)}
              className="cursor-pointer transition-all flex items-center justify-between"
              style={{ padding: '10px 14px', fontSize: 14, letterSpacing: '0.06em' }}
              onMouseEnter={e => { if (!open) e.currentTarget.style.background = 'rgba(6,182,212,0.12)' }}
              onMouseLeave={e => { if (!open) e.currentTarget.style.background = 'rgba(6,182,212,0.03)' }}
            >
              <span style={{ color: open ? '#e8f4ff' : 'rgba(200,225,245,0.75)', fontWeight: 500 }}>
                {it.label}
              </span>
              <span style={{
                fontSize: 11, color: 'rgba(6, 182, 212, 0.7)',
                transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.25s ease',
              }}>
                ▸
              </span>
            </div>
            {open && (
              <div style={{
                padding: '2px 14px 12px', fontSize: 14, lineHeight: 1.9, letterSpacing: '0.03em',
                color: 'rgba(195,218,240,0.88)', animation: 'contentIn 0.3s ease both',
              }}>
                {it.body}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ══════════════════════════════════════════════
// 术式点选条目（可交互：点击卡片查看描述）
// ══════════════════════════════════════════════
function ChipItems({ items, baseKey }: { items: SpeciesSectionItem[]; baseKey: string }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const active = items[activeIdx]
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {items.map((it, i) => {
          const active = i === activeIdx
          return (
            <div
              key={`${baseKey}-${i}`}
              onClick={() => setActiveIdx(i)}
              className="rounded-lg cursor-pointer transition-all"
              style={{
                padding: '8px 16px', fontSize: 13, letterSpacing: '0.06em',
                color: active ? '#e8f4ff' : 'rgba(180,210,230,0.6)',
                background: active ? 'rgba(6,182,212,0.16)' : 'rgba(6,182,212,0.04)',
                border: active ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.1)',
                boxShadow: active ? '0 0 18px -6px rgba(6,182,212,0.45)' : 'none',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = 'rgba(6,182,212,0.35)' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = 'rgba(6,182,212,0.1)' }}
            >
              {it.label}
            </div>
          )
        })}
      </div>
      {active && (
        <div key={`${baseKey}-${activeIdx}`} className="rounded-lg" style={{
          padding: '14px 16px',
          background: 'rgba(6,182,212,0.05)',
          border: '1px solid rgba(6,182,212,0.15)',
          animation: 'contentIn 0.3s ease both',
        }}>
          <div style={{
            fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
            color: 'rgba(103, 232, 249, 0.85)', marginBottom: 6,
          }}>
            {active.label}
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.9, letterSpacing: '0.03em', color: 'rgba(195,218,240,0.88)' }}>
            {active.body}
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════
// 物种详情面板 —— 面板基座与骑士团详情（DetailPanel）同构
// ══════════════════════════════════════════════
export default function SpeciesPanel({ category, onClose }: {
  category: string
  onClose: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const [leftCardHovered, setLeftCardHovered] = useState(false)
  const [rightCardHovered, setRightCardHovered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [shimmerKey, setShimmerKey] = useState(0)
  const [entries, setEntries] = useState<SpeciesEntry[]>([])
  const [selected, setSelected] = useState<SpeciesEntry | null>(null)
  const [contentKey, setContentKey] = useState(0)
  const [leftKey, setLeftKey] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  // 分类切换时拉取物种列表并重置列表动画
  useEffect(() => {
    setSelected(null)
    setLeftKey(k => k + 1)
    fetch(`/api/species?category=${encodeURIComponent(category)}`).then(r => r.json()).then(j => {
      if (j.code === 200 && Array.isArray(j.data)) {
        setEntries(j.data)
        if (j.data.length > 0) setSelected(j.data[0])
      }
    }).catch(() => setEntries([]))
  }, [category])

  const selectEntry = (e: SpeciesEntry) => {
    setSelected(e)
    setContentKey(k => k + 1)
  }

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  const sel = selected ? { ...selected, data: parseData(selected) } : null

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* 右侧面板 —— 与 DetailPanel 同位同基座 */}
      <div
        className="absolute top-12 bottom-12 flex items-center pointer-events-auto"
        style={{
          left: '38vw',
          right: '6vw',
          perspective: '1600px',
          perspectiveOrigin: 'left center',
          animation: closing ? 'panelOut 0.35s ease forwards' : 'panelIn 0.4s 0.1s ease both',
        }}
      >
        <style>{`
          @keyframes panelIn {
            from { opacity: 0; transform: translateX(60px); }
            to   { opacity: 1; transform: translateX(0); }
          }
          @keyframes panelOut {
            from { opacity: 1; transform: translateX(0); }
            to   { opacity: 0; transform: translateX(60px); }
          }
          @keyframes textShimmer {
            0%   { transform: translate(0, 0); }
            10%  { transform: translate(-1px, 0.5px); }
            20%  { transform: translate(1px, -0.8px); }
            30%  { transform: translate(-0.6px, 0.3px); }
            40%  { transform: translate(0.4px, -0.4px); }
            60%  { transform: translate(-0.2px, 0.2px); }
            100% { transform: translate(0, 0); }
          }
          @keyframes contentIn {
            from { opacity: 0; transform: translateX(40px); filter: blur(4px); }
            to   { opacity: 1; transform: translateX(0); filter: blur(0); }
          }
        `}</style>
        <div style={{
          width: '100%',
          height: '100%',
          transform: hovered
            ? 'rotateY(-6deg) scale(1.01)'
            : 'rotateY(-10deg) scale(1)',
          transition: 'transform 0.5s ease',
          transformStyle: 'preserve-3d',
        }}>
          {/* 外发光 */}
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 22,
            background: hovered ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
            filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease',
          }} />

          {/* 面板基座 */}
          <div
            onMouseEnter={() => { setHovered(true); setShimmerKey(k => k + 1) }}
            onMouseLeave={() => setHovered(false)}
            style={{
              width: '100%', height: '100%', borderRadius: 16, position: 'relative',
              border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
              background: `
                radial-gradient(ellipse at 30% 20%, rgba(6,30,48,0.15) 0%, transparent 60%),
                radial-gradient(ellipse at 70% 80%, rgba(4,20,36,0.1) 0%, transparent 50%),
                rgba(2,10,18,0.55)
              `,
              backdropFilter: 'blur(32px)',
              boxShadow: hovered
                ? '0 0 80px -20px rgba(6,182,212,0.3), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.18)'
                : '0 0 60px -20px rgba(6,182,212,0.18), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.1)',
              transition: 'all 0.5s ease',
              overflow: 'visible',
            }}
          >
            {/* 内描边 */}
            <div style={{
              position: 'absolute', inset: 3, borderRadius: 13, pointerEvents: 'none',
              border: '1.5px solid rgba(6,182,212,0.5)',
              boxShadow: '0 0 20px -6px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'absolute', inset: 7, borderRadius: 11, pointerEvents: 'none',
              border: '1px solid rgba(6,182,212,0.3)',
            }} />

            {/* 顶部反光 */}
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.35), transparent)',
              pointerEvents: 'none',
            }} />

            {/* 关闭按钮 */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
              style={{
                background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
                color: 'rgba(6, 182, 212, 0.76)', fontSize: 14,
              }}
            >
              ✕
            </button>

            {/* 内容区：标题 + 上物种卡片条 + 下详情 */}
            <div className="relative z-10 h-full flex flex-col p-6 pt-12">
              <div style={{ animation: 'contentIn 0.45s ease both' }}>
                <h2 key={shimmerKey} style={{
                  fontSize: 32, fontWeight: 700, letterSpacing: '0.12em',
                  marginBottom: 8, paddingLeft: 28, paddingTop: 14,
                  color: '#e8f4ff',
                  textShadow: '0 1px 0 rgba(6,182,212,0.4), 0 2px 0 rgba(6,182,212,0.25), 0 3px 6px rgba(0,0,0,0.4), 0 0 20px rgba(6,182,212,0.35), 0 0 40px rgba(6,182,212,0.15), 0 0 80px rgba(6,182,212,0.08)',
                  animation: shimmerKey > 0 ? 'textShimmer 0.6s ease forwards' : 'none',
                }}>
                  {category}
                </h2>
              </div>

              <div className="flex flex-col gap-3 flex-1" style={{ minHeight: 0 }}>
                {/* 上：物种卡片条（图标 + 名称），悬停时向镜头贴近并发光 */}
                <div
                  onMouseEnter={() => setLeftCardHovered(true)}
                  onMouseLeave={() => setLeftCardHovered(false)}
                  className="rounded-xl flex-shrink-0 transition-all duration-500"
                  style={{
                    padding: '16px 14px',
                    display: 'flex', alignItems: 'center',
                    background: leftCardHovered
                      ? 'radial-gradient(ellipse at 40% 30%, rgba(6,182,212,0.12), rgba(6,34,52,0.14), transparent 70%), rgba(3,16,26,0.62)'
                      : 'radial-gradient(ellipse at 40% 30%, rgba(4,24,40,0.12), transparent), rgba(2,12,20,0.45)',
                    border: leftCardHovered ? '1px solid rgba(6,182,212,0.55)' : '1px solid rgba(6,182,212,0.22)',
                    backdropFilter: 'blur(28px)',
                    boxShadow: leftCardHovered
                      ? '0 0 44px -8px rgba(6,182,212,0.4), 0 0 80px -16px rgba(6,182,212,0.22), 0 14px 36px -10px rgba(0,0,0,0.6)'
                      : '0 8px 24px -8px rgba(0,0,0,0.45), 0 0 16px -5px rgba(6,182,212,0.1), inset 0 1px 0 rgba(6,182,212,0.08)',
                    transform: leftCardHovered ? 'translateZ(24px) scale(1.015)' : 'none',
                  }}
                >
                  {/* 垂直内边距给卡片悬停放大留出空间，避免被裁切 */}
                  <div key={leftKey} ref={listRef} className="flex gap-3 overflow-x-auto w-full" style={{ padding: '10px 2px', animation: 'contentIn 0.45s ease both' }}>
                    {entries.length === 0 ? (
                      <div style={{ padding: '18px 12px', fontSize: 14, color: 'rgba(6, 182, 212, 0.45)', letterSpacing: '0.05em' }}>
                        该分类下暂无物种记录
                      </div>
                    ) : entries.map(e => {
                      const active = selected?.id === e.id
                      return (
                        <div
                          key={e.id}
                          onClick={() => selectEntry(e)}
                          className="rounded-xl cursor-pointer transition-all flex-shrink-0"
                          style={{
                            width: 128, padding: '12px 10px 10px',
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                            background: active ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.03)',
                            border: active ? '1px solid rgba(6,182,212,0.4)' : '1px solid rgba(6,182,212,0.08)',
                            boxShadow: active ? '0 0 22px -6px rgba(6,182,212,0.35)' : 'none',
                          }}
                          onMouseEnter={ev => {
                            ev.currentTarget.style.transform = 'translateY(-4px) scale(1.04)'
                            ev.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'
                            ev.currentTarget.style.boxShadow = '0 0 26px -6px rgba(6,182,212,0.45)'
                          }}
                          onMouseLeave={ev => {
                            ev.currentTarget.style.transform = 'none'
                            ev.currentTarget.style.borderColor = active ? 'rgba(6,182,212,0.4)' : 'rgba(6,182,212,0.08)'
                            ev.currentTarget.style.boxShadow = active ? '0 0 22px -6px rgba(6,182,212,0.35)' : 'none'
                          }}
                        >
                          {/* 物种图标位（后续可换成实际图标图） */}
                          <div style={{
                            width: 56, height: 56, borderRadius: 12,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: active ? 'rgba(6,182,212,0.14)' : 'rgba(6,182,212,0.05)',
                            border: '1px solid rgba(6,182,212,0.18)',
                          }}>
                            <svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke={active ? '#67e8f9' : 'rgba(34,211,238,0.65)'} strokeWidth="1.5">
                              <path d="M24 6 L39 15 V33 L24 42 L9 33 V15 Z" opacity="0.55" />
                              <circle cx="24" cy="24" r="9" opacity="0.35" />
                              <circle cx="24" cy="24" r="3.5" fill={active ? '#67e8f9' : 'rgba(34,211,238,0.65)'} stroke="none" opacity="0.8" />
                            </svg>
                          </div>
                          <span style={{
                            fontSize: 13, letterSpacing: '0.05em',
                            color: active ? '#e8f4ff' : 'rgba(180,210,230,0.6)',
                            textShadow: active ? '0 0 8px rgba(6,182,212,0.35)' : 'none',
                            whiteSpace: 'nowrap',
                          }}>
                            {e.title}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* 下：详情（悬停同样向镜头贴近并发光） */}
                <div
                  onMouseEnter={() => setRightCardHovered(true)}
                  onMouseLeave={() => setRightCardHovered(false)}
                  className="flex-1 rounded-xl transition-all duration-500"
                  style={{
                    background: rightCardHovered
                      ? 'radial-gradient(ellipse at 50% 0%, rgba(6,182,212,0.08), transparent 60%), rgba(2,12,20,0.42)'
                      : 'rgba(2,12,20,0.35)',
                    border: rightCardHovered ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.12)',
                    backdropFilter: 'blur(20px)',
                    boxShadow: rightCardHovered
                      ? '0 0 44px -10px rgba(6,182,212,0.35), 0 14px 36px -10px rgba(0,0,0,0.55)'
                      : 'none',
                    transform: rightCardHovered ? 'translateZ(20px) scale(1.008)' : 'none',
                    overflow: 'hidden',
                  }}>
                  {sel ? (
                    <div key={contentKey} className="h-full overflow-y-auto" style={{ padding: '22px 26px', animation: 'contentIn 0.45s ease both' }}>
                      {/* 名称 + 概述 */}
                      <div style={{
                        fontSize: 20, fontWeight: 600, letterSpacing: '0.08em',
                        color: 'rgba(220,242,255,0.92)', marginBottom: 10,
                        textShadow: '0 0 10px rgba(6,182,212,0.25)',
                      }}>
                        {sel.title}
                      </div>
                      {sel.content && (
                        <div style={{
                          fontSize: 15, lineHeight: 2, letterSpacing: '0.04em',
                          color: 'rgba(195,218,240,0.88)', marginBottom: 16,
                        }}>
                          {sel.content}
                        </div>
                      )}

                      {/* 属性资料格 */}
                      {sel.data?.stats && sel.data.stats.length > 0 && (
                        <div style={{ marginBottom: 20 }}>
                          <SectionHeader title="基础资料" />
                          <StatGrid stats={sel.data.stats} />
                        </div>
                      )}

                      {/* 结构化区段 */}
                      {sel.data?.sections?.map((sec, si) => (
                        <div key={si} style={{ marginBottom: 22 }}>
                          <SectionHeader title={sec.title} />
                          {sec.intro && (
                            <div style={{
                              fontSize: 14, lineHeight: 1.9, letterSpacing: '0.03em',
                              color: 'rgba(195,218,240,0.88)', marginBottom: 12,
                            }}>
                              {sec.intro}
                            </div>
                          )}
                          {sec.body && (
                            <div style={{
                              fontSize: 14, lineHeight: 2, letterSpacing: '0.03em',
                              color: 'rgba(195,218,240,0.88)', whiteSpace: 'pre-line',
                            }}>
                              {sec.body}
                            </div>
                          )}
                          {sec.items && sec.items.length > 0 && (
                            sec.layout === 'chips'
                              ? <ChipItems items={sec.items} baseKey={`s${si}`} />
                              : <AccordionItems items={sec.items} baseKey={`s${si}`} />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center" style={{ fontSize: 14, color: 'rgba(6, 182, 212, 0.45)', letterSpacing: '0.08em' }}>
                      从上方选择一个物种查看详情
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
