import { useState, useEffect } from 'react'
import { CATEGORIES, TOTAL_VOLUMES, categoryVolumes, type ArchiveCategory } from '../library/archiveData'

// ══════════════════════════════════════════════════════════
// 极简档案库
//   只保留：星海氛围层 + 排印层级（编号 / 卷宗名 / 卷数）
//   刻意舍弃：馆徽、字纹、角标、折角、标尺、雷达、数据流、机读状态栏
//   一级 = 分类主词条（文件夹形，正对屏幕）；二级 = 分类内条目索引
// ══════════════════════════════════════════════════════════

/** 无框文字按钮：返回主页 / 返回总目 */
function TextButton({ label, onClick }: { label: string; onClick?: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      className="cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flexShrink: 0, padding: '4px 2px',
        background: 'none', border: 'none', fontFamily: 'inherit', cursor: 'pointer',
        fontSize: 11.5, letterSpacing: '0.18em',
        color: hovered ? '#eaf6ff' : 'rgba(178,208,228,0.55)',
        transition: 'color 0.25s ease',
      }}
    >{label}</button>
  )
}

/** 顶部横带：返回 · 标题 · 检索 · 卷数 */
function TopBar({ level, title, onBack, onExit, query, onQuery }: {
  level: 1 | 2
  title?: string
  onBack?: () => void
  onExit?: () => void
  query?: string
  onQuery?: (v: string) => void
}) {
  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, height: 60, zIndex: 30,
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 clamp(18px, 2.4vw, 40px)',
      background: 'linear-gradient(180deg, rgba(3,13,22,0.92), rgba(3,12,20,0.6))',
      backdropFilter: 'blur(14px)',
      borderBottom: '1px solid rgba(6,182,212,0.14)',
      animation: 'libTopIn 0.5s ease both',
    }}>
      <style>{`
        @keyframes libTopIn { from { opacity: 0; transform: translateY(-100%); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <TextButton label="◂ 主页" onClick={onExit} />
      <span style={{ width: 1, height: 16, background: 'rgba(6,182,212,0.16)', flexShrink: 0 }} />

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexShrink: 0 }}>
        <span style={{
          fontSize: 19, fontWeight: 600, letterSpacing: '0.3em', textIndent: '0.3em',
          color: '#e8f5ff', fontFamily: '"Noto Serif SC", "SimSun", serif',
        }}>大书库</span>
        <span className="lib-en" style={{ fontSize: 9, letterSpacing: '0.32em', color: 'rgba(6,182,212,0.42)', fontFamily: 'monospace' }}>
          GRAND ARCHIVE
        </span>
      </div>

      {level === 2 && (
        <>
          <span style={{ width: 1, height: 16, background: 'rgba(6,182,212,0.16)', flexShrink: 0 }} />
          <TextButton label="◂ 总目" onClick={onBack} />
          <span style={{
            fontSize: 13.5, letterSpacing: '0.16em', color: 'rgba(232,245,255,0.9)',
            fontFamily: '"Noto Serif SC", "SimSun", serif', whiteSpace: 'nowrap',
          }}>{title}</span>
        </>
      )}

      <span style={{ flex: 1 }} />

      <div className="lib-search" style={{
        display: 'flex', alignItems: 'center', flexShrink: 0,
        width: 'clamp(130px, 15vw, 210px)', padding: '4px 2px',
        borderBottom: '1px solid rgba(6,182,212,0.2)',
        transition: 'border-color 0.3s ease',
      }}>
        <input
          value={query ?? ''}
          onChange={e => onQuery?.(e.target.value)}
          placeholder="检索词条"
          style={{
            flex: 1, width: '100%', background: 'none', border: 'none', outline: 'none',
            color: 'rgba(224,242,255,0.88)', fontSize: 11.5, letterSpacing: '0.08em',
            fontFamily: 'monospace',
          }}
        />
      </div>

      <span className="lib-vol" style={{
        flexShrink: 0, fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.18em',
        color: 'rgba(6,182,212,0.45)',
      }}>{TOTAL_VOLUMES} 卷 · {CATEGORIES.length} 类</span>
    </div>
  )
}

// ══════════════════════════════════════════════════════════
// 一级：分类主词条（文件夹形）
//   结构：承台阴影 → 夹背板 → 顶签(编号) → 夹前板(卷宗名 + 卷数)
//   默认完全正对屏幕；悬停时夹体抬离承台、顶签亮起
// ══════════════════════════════════════════════════════════
function HeadwordCard({ cat, delay, onOpen }: {
  cat: ArchiveCategory; delay: number; onOpen: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const lit = hovered

  return (
    <div
      className="lib-card"
      onClick={onOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative', cursor: 'pointer',
        perspective: '900px', perspectiveOrigin: '50% 100%',
        animation: `libCardIn 0.6s ${delay}s ease both`,
      }}
    >
      {/* 承台阴影 */}
      <div style={{
        position: 'absolute', left: '4%', right: '4%', bottom: -8, height: 14,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at 50% 35%, rgba(4,34,52,0.7), transparent 72%)',
        filter: 'blur(6px)',
        opacity: lit ? 0.85 : 0.5,
        transition: 'opacity 0.4s ease',
        pointerEvents: 'none',
      }} />

      {/* 夹体（默认平置，悬停抬离） */}
      <div style={{
        position: 'absolute', inset: '12px 0 8px 0',
        transform: lit ? 'translateY(-7px) translateZ(22px)' : 'none',
        transition: 'transform 0.4s cubic-bezier(0.2,0.8,0.3,1.05)',
        pointerEvents: 'none',
      }}>
        {/* 夹背板（错位后层，形成厚度） */}
        <div style={{
          position: 'absolute', inset: 0, top: 6, left: 4, right: -3,
          borderRadius: 10, background: '#04121c',
          border: '1px solid rgba(6,182,212,0.12)',
        }} />

        {/* 顶签（文件夹凸出部分，承编号） */}
        <div style={{
          position: 'absolute', top: -11, left: 0, width: '44%', height: 20,
          borderRadius: '6px 8px 0 0',
          background: lit
            ? 'linear-gradient(180deg, rgba(13,60,82,0.98), rgba(8,40,56,0.98))'
            : 'linear-gradient(180deg, rgba(8,44,62,0.95), rgba(5,28,40,0.95))',
          border: lit ? '1px solid rgba(103,232,249,0.6)' : '1px solid rgba(6,182,212,0.3)',
          borderBottom: 'none',
          display: 'flex', alignItems: 'center', paddingLeft: 11,
          transition: 'all 0.4s ease',
        }}>
          <span style={{
            fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.16em', fontWeight: 600,
            color: lit ? 'rgba(242,214,124,1)' : 'rgba(212,175,55,0.72)',
            transition: 'color 0.4s ease',
          }}>{cat.code}</span>
        </div>

        {/* 夹前板（卷宗面） */}
        <div style={{
          position: 'absolute', inset: 0, top: 6,
          borderRadius: '3px 10px 10px 10px',
          background: lit
            ? 'linear-gradient(168deg, #0a3049 0%, #04151f 100%)'
            : 'linear-gradient(168deg, #072336 0%, #04121c 100%)',
          border: lit ? '1px solid rgba(103,232,249,0.6)' : '1px solid rgba(6,182,212,0.24)',
          boxShadow: lit
            ? '0 0 36px -12px rgba(6,182,212,0.6), 0 18px 32px -20px rgba(0,0,0,0.9)'
            : '0 12px 26px -20px rgba(0,0,0,0.8)',
          transition: 'all 0.4s ease',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 12,
        }}>
          <span style={{
            fontSize: 'clamp(14.5px, 1.1vw, 18.5px)', fontWeight: 600, letterSpacing: '0.16em', textIndent: '0.16em',
            color: lit ? '#ffffff' : '#dff0fb',
            fontFamily: '"Noto Serif SC", "SimSun", serif',
            textShadow: lit ? '0 0 16px rgba(6,182,212,0.5)' : 'none',
            transition: 'all 0.4s ease',
          }}>{cat.name}</span>
          <span style={{
            width: lit ? 54 : 24, height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.6), transparent)',
            transition: 'width 0.45s ease',
          }} />
          <span style={{
            fontSize: 9.5, fontFamily: 'monospace', letterSpacing: '0.16em',
            color: 'rgba(138,204,230,0.6)',
          }}>{categoryVolumes(cat)} 卷</span>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════
// 二级：条目卡（编号 · 分组 · 词条名）
// ══════════════════════════════════════════════════════════
function EntryCard({ code, title, group, delay }: {
  code: string; title: string; group: string; delay: number
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      className="lib-entry"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative', padding: '15px 17px', borderRadius: 11,
        cursor: 'pointer', minHeight: 116,
        display: 'flex', flexDirection: 'column',
        background: hovered
          ? 'linear-gradient(168deg, #0a2b41 0%, #04141f 100%)'
          : 'linear-gradient(168deg, #061c2c 0%, #040f18 100%)',
        border: hovered ? '1px solid rgba(103,232,249,0.42)' : '1px solid rgba(6,182,212,0.14)',
        boxShadow: hovered
          ? '0 0 28px -10px rgba(6,182,212,0.45), 0 16px 30px -18px rgba(0,0,0,0.7)'
          : '0 10px 22px -16px rgba(0,0,0,0.55)',
        transform: hovered ? 'translateY(-4px)' : 'none',
        transition: 'all 0.3s ease',
        animation: `libEntryIn 0.45s ${delay}s ease both`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{
          fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em',
          color: hovered ? 'rgba(238,210,120,0.9)' : 'rgba(212,175,55,0.55)',
          transition: 'color 0.3s ease',
        }}>{code}</span>
        <span style={{ fontSize: 9.5, letterSpacing: '0.12em', color: 'rgba(120,196,222,0.55)' }}>{group}</span>
      </div>

      <div style={{
        marginTop: 12, fontSize: 15.5, fontWeight: 500, letterSpacing: '0.06em', lineHeight: 1.55,
        color: hovered ? '#ffffff' : 'rgba(222,240,252,0.88)',
        fontFamily: '"Noto Serif SC", "SimSun", serif',
        transition: 'color 0.3s ease',
      }}>{title}</div>
    </div>
  )
}

/** 二级左侧：分组索引项 */
function GroupItem({ label, count, active, onClick }: {
  label: string; count: number; active: boolean; onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onClick}
      className="cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '7px 10px', borderRadius: 7, marginBottom: 3,
        fontSize: 13, letterSpacing: '0.05em',
        color: active ? '#eaf9ff' : hovered ? 'rgba(225,242,255,0.88)' : 'rgba(182,212,232,0.6)',
        background: active ? 'rgba(6,182,212,0.11)' : 'transparent',
        transition: 'all 0.25s ease',
      }}
    >
      <span>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(6,182,212,0.45)' }}>{count}</span>
    </div>
  )
}

// ══════════════════════════════════════════════════════════
// 页面
// ══════════════════════════════════════════════════════════
export default function LibraryPage({ onExit }: { onExit?: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [sweeping, setSweeping] = useState(false)
  const [activeGroup, setActiveGroup] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const current = openId ? CATEGORIES.find(c => c.id === openId) ?? null : null

  const openCategory = (id: string) => {
    if (sweeping) return
    setSweeping(true)
    window.setTimeout(() => { setOpenId(id); setActiveGroup(null); setQuery('') }, 330)
    window.setTimeout(() => setSweeping(false), 780)
  }
  const back = () => {
    if (sweeping) return
    setSweeping(true)
    window.setTimeout(() => setOpenId(null), 330)
    window.setTimeout(() => setSweeping(false), 780)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && openId) back() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId])

  const visibleEntries = current
    ? current.groups
        .filter(g => activeGroup === null || g.id === activeGroup)
        .flatMap(g => g.entries.map(e => ({ g, e })))
    : []
  const searched = query.trim()
    ? visibleEntries.filter(({ e }) => e.title.toLowerCase().includes(query.trim().toLowerCase()))
    : visibleEntries

  return (
    <div style={{
      position: 'fixed', inset: 0, overflow: 'hidden',
      background: `
        radial-gradient(ellipse at 20% -10%, rgba(6,44,66,0.42) 0%, transparent 58%),
        radial-gradient(ellipse at 82% 110%, rgba(4,22,38,0.42) 0%, transparent 58%),
        #030a12
      `,
    }}>
      <style>{`
        @keyframes libCardIn  { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes libEntryIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes libFadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes libRiseIn  { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes libSweep {
          from { transform: translateX(-130%) skewX(-13deg); }
          to   { transform: translateX(2%) skewX(-13deg); }
        }

        /* ── 星海漂移：位移量与 background-size 严格相等，无缝循环 ── */
        @keyframes libStarDrift  { from { transform: translate3d(0,0,0); }    to { transform: translate3d(0,-200px,0); } }
        @keyframes libStarDriftX { from { transform: translate3d(0,0,0); }    to { transform: translate3d(-300px,-150px,0); } }
        @keyframes libTwinkle    { 0%,100% { opacity: 0.2; } 50% { opacity: 0.55; } }

        /* ── 一级词条墙：每行 4 张，余数行居中；按断点降列 ── */
        .lib-cards {
          --lib-gap: clamp(16px, 2vw, 40px);
          display: flex; flex-wrap: wrap; justify-content: center; gap: var(--lib-gap);
        }
        /* 4 列 → 4+3 是 7 张卡唯一均衡的排法，故尽量保持 4 列 */
        .lib-card { flex: 0 0 calc((100% - 3 * var(--lib-gap)) / 4); height: clamp(132px, 19vh, 200px); }
        @media (max-width: 860px) { .lib-card { flex-basis: calc((100% - 2 * var(--lib-gap)) / 3); } }
        @media (max-width: 640px) { .lib-card { flex-basis: calc((100% - var(--lib-gap)) / 2); } }
        @media (max-width: 440px) { .lib-card { flex-basis: 100%; height: 112px; } }

        .lib-search:focus-within { border-bottom-color: rgba(103,232,249,0.6) !important; }
        .lib-search input::placeholder { color: rgba(120,170,196,0.42); }

        /* 顶栏在窄屏逐级收起次要信息，避免挤压溢出 */
        @media (max-width: 780px) { .lib-en  { display: none; } }
        @media (max-width: 560px) { .lib-vol { display: none; } }
        @media (max-width: 620px) { .lib-search { width: 104px !important; } }
        @media (max-width: 640px) { .lib-index { width: 148px !important; } }

        .lib-scroll::-webkit-scrollbar { width: 6px; }
        .lib-scroll::-webkit-scrollbar-thumb { background: rgba(6,182,212,0.25); border-radius: 3px; }
        .lib-scroll::-webkit-scrollbar-track { background: transparent; }

        /* 无障碍：用户偏好减少动效时关闭所有动画 */
        @media (prefers-reduced-motion: reduce) {
          .lib-stars, .lib-twinkle, .lib-card, .lib-entry, .lib-sweep { animation: none !important; }
        }
      `}</style>

      {/* ── 星海（两层视差 + 呼吸层） ── */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {/* 远层：细密微星，缓慢上行 */}
        <div className="lib-stars" style={{
          position: 'absolute', inset: '-200px 0 0 0',
          backgroundImage: `
            radial-gradient(1px 1px at 20px 30px, rgba(180,225,250,0.5), transparent),
            radial-gradient(1px 1px at 90px 120px, rgba(200,238,255,0.42), transparent),
            radial-gradient(1.2px 1.2px at 150px 60px, rgba(190,232,252,0.46), transparent),
            radial-gradient(1px 1px at 60px 170px, rgba(180,225,250,0.36), transparent),
            radial-gradient(1px 1px at 130px 190px, rgba(200,238,255,0.38), transparent)
          `,
          backgroundSize: '200px 200px',
          backgroundRepeat: 'repeat',
          animation: 'libStarDrift 70s linear infinite',
        }} />
        {/* 近层：稍亮、斜向漂移（深度视差） */}
        <div className="lib-stars" style={{
          position: 'absolute', inset: '-150px -300px 0 0',
          backgroundImage: `
            radial-gradient(1.4px 1.4px at 45px 80px, rgba(210,242,255,0.7), transparent),
            radial-gradient(1.6px 1.6px at 200px 40px, rgba(220,246,255,0.55), transparent),
            radial-gradient(1.3px 1.3px at 150px 210px, rgba(200,238,255,0.5), transparent)
          `,
          backgroundSize: '300px 300px',
          backgroundRepeat: 'repeat',
          animation: 'libStarDriftX 95s linear infinite',
          opacity: 0.7,
        }} />
        {/* 呼吸层 */}
        <div className="lib-twinkle" style={{
          position: 'absolute', inset: 0,
          backgroundImage: `
            radial-gradient(2px 2px at 30% 18%, rgba(165,243,252,0.7), transparent),
            radial-gradient(2.4px 2.4px at 72% 44%, rgba(200,248,255,0.6), transparent),
            radial-gradient(2px 2px at 16% 76%, rgba(165,243,252,0.5), transparent),
            radial-gradient(2.2px 2.2px at 88% 82%, rgba(200,248,255,0.55), transparent)
          `,
          animation: 'libTwinkle 7s ease-in-out infinite',
        }} />
      </div>

      <TopBar level={current ? 2 : 1} title={current?.name} onBack={back} onExit={onExit} query={query} onQuery={setQuery} />

      {sweeping && (
        <div className="lib-sweep" style={{
          position: 'fixed', inset: '-10% -22%', zIndex: 60, pointerEvents: 'none',
          background: 'linear-gradient(101deg, transparent 0%, rgba(6,182,212,0.24) 32%, rgba(2,10,18,0.96) 57%, rgba(2,10,18,0.99) 100%)',
          animation: 'libSweep 0.66s cubic-bezier(0.7,0,0.3,1) both',
        }} />
      )}

      {current === null ? (
        /* ══════ 一级：总目 ══════ */
        <div className="lib-scroll" style={{
          position: 'absolute', inset: 0, paddingTop: 60,
          overflowY: 'auto', overflowX: 'hidden',
          animation: 'libFadeIn 0.5s ease both',
        }}>
          <div style={{
            minHeight: 'calc(100% - 60px)', boxSizing: 'border-box',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 'clamp(18px, 3vh, 36px)',
            padding: 'clamp(24px, 4.5vh, 60px) clamp(14px, 2.4vw, 40px)',
          }}>
            {/* 题额 */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9, flexShrink: 0 }}>
              <span style={{
                fontSize: 15, letterSpacing: '0.42em', textIndent: '0.42em',
                color: 'rgba(223,242,251,0.86)', fontFamily: '"Noto Serif SC", "SimSun", serif',
              }}>帝国档案总目</span>
              <span style={{ width: 34, height: 1, background: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.5), transparent)' }} />
            </div>

            {/* 词条墙 / 空态 */}
            {CATEGORIES.length === 0 ? (
              <div style={{
                flexShrink: 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 11,
                padding: 'clamp(30px, 6vh, 72px) clamp(24px, 5vw, 80px)',
              }}>
                <span style={{
                  fontSize: 15, letterSpacing: '0.3em', textIndent: '0.3em',
                  color: 'rgba(198,226,242,0.46)', fontFamily: '"Noto Serif SC", "SimSun", serif',
                }}>库中暂无卷宗</span>
                <span style={{
                  fontSize: 9.5, letterSpacing: '0.28em', textIndent: '0.28em',
                  color: 'rgba(6,182,212,0.38)', fontFamily: 'monospace',
                }}>ARCHIVE EMPTY · PENDING CATALOGUING</span>
              </div>
            ) : (
              <div style={{
                flexShrink: 0,
                width: '100%', maxWidth: 1560,
                padding: 'clamp(18px, 2.4vh, 32px) clamp(14px, 1.8vw, 30px)',
                borderRadius: 18,
                background: 'linear-gradient(170deg, rgba(4,20,33,0.55), rgba(3,12,21,0.62))',
                border: '1px solid rgba(6,182,212,0.14)',
                boxShadow: 'inset 0 0 70px -40px rgba(6,182,212,0.26), 0 30px 60px -36px rgba(0,0,0,0.85)',
                backdropFilter: 'blur(10px)',
              }}>
                <div className="lib-cards">
                  {CATEGORIES.map((c, i) => (
                    <HeadwordCard key={c.id} cat={c} delay={0.06 + i * 0.05} onOpen={() => openCategory(c.id)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ══════ 二级：分类内条目索引 ══════ */
        <div style={{
          position: 'absolute', inset: 0, paddingTop: 60,
          display: 'flex', minHeight: 0,
          animation: 'libRiseIn 0.5s ease both',
        }}>
          {/* 左：分组索引 */}
          <div className="lib-scroll lib-index" style={{
            width: 210, flexShrink: 0, overflowY: 'auto',
            padding: '24px 14px 20px clamp(18px, 2.4vw, 40px)',
            borderRight: '1px solid rgba(6,182,212,0.1)',
          }}>
            <div style={{
              fontSize: 9.5, letterSpacing: '0.24em', fontFamily: 'monospace',
              color: 'rgba(120,200,228,0.6)', marginBottom: 12,
            }}>分类索引</div>

            <GroupItem label="全部条目" count={categoryVolumes(current)} active={activeGroup === null} onClick={() => setActiveGroup(null)} />
            {current.groups.map(g => (
              <GroupItem key={g.id} label={g.name} count={g.entries.length} active={activeGroup === g.id} onClick={() => setActiveGroup(g.id)} />
            ))}

            <div style={{ margin: '26px 0 18px', height: 1, background: 'linear-gradient(90deg, rgba(6,182,212,0.2), transparent)' }} />
            <div style={{
              fontSize: 9.5, letterSpacing: '0.24em', fontFamily: 'monospace',
              color: 'rgba(120,200,228,0.6)', marginBottom: 13,
            }}>其他分类</div>
            {CATEGORIES.filter(c => c.id !== current.id).map(c => (
              <OtherCategoryItem key={c.id} cat={c} onOpen={() => openCategory(c.id)} />
            ))}
          </div>

          {/* 右：词条网格 */}
          <div className="lib-scroll" style={{ flex: 1, overflowY: 'auto', padding: '22px clamp(18px, 2.4vw, 40px) 24px clamp(18px, 2.2vw, 34px)', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
              <span style={{
                fontSize: 22, fontWeight: 600, letterSpacing: '0.2em',
                color: 'rgba(232,245,255,0.95)', fontFamily: '"Noto Serif SC", "SimSun", serif',
              }}>{current.name}</span>
              <span style={{ fontSize: 10, letterSpacing: '0.24em', color: 'rgba(6,182,212,0.48)', fontFamily: 'monospace' }}>
                {current.code} · {current.en} · {categoryVolumes(current)} 卷
              </span>
            </div>
            <div style={{
              marginTop: 16, height: 1,
              background: 'linear-gradient(90deg, rgba(103,232,249,0.36), rgba(6,182,212,0.08) 55%, transparent)',
            }} />

            {searched.length === 0 ? (
              <div style={{
                marginTop: 46, textAlign: 'center',
                fontSize: 12, letterSpacing: '0.2em', color: 'rgba(6,182,212,0.4)',
                fontFamily: 'monospace',
              }}>未检索到条目</div>
            ) : (
              <div style={{
                marginTop: 20,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                gap: 14,
              }}>
                {searched.map(({ g, e }, i) => (
                  <EntryCard
                    key={`${g.id}-${e.title}`}
                    code={`${current.char}·${String(i + 1).padStart(3, '0')}`}
                    title={e.title}
                    group={g.name}
                    delay={0.04 + i * 0.03}
                  />
                ))}
              </div>
            )}
            <div style={{ height: 24 }} />
          </div>
        </div>
      )}
    </div>
  )
}

/** 二级左侧：「其他分类」跳转项 */
function OtherCategoryItem({ cat, onOpen }: { cat: ArchiveCategory; onOpen: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onOpen}
      className="cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '6px 10px', borderRadius: 7, marginBottom: 2,
        fontSize: 12.5, letterSpacing: '0.05em',
        color: hovered ? 'rgba(225,242,255,0.9)' : 'rgba(170,202,224,0.48)',
        background: hovered ? 'rgba(6,182,212,0.06)' : 'transparent',
        transition: 'all 0.25s ease',
      }}
    >
      <span>{cat.name}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(212,175,55,0.45)' }}>{cat.code}</span>
    </div>
  )
}
