import { useState, useEffect } from 'react'
import { CATEGORIES, TOTAL_VOLUMES, categoryVolumes, type ArchiveCategory } from '../library/archiveData'

// ══════════════════════════════════════════════════════════
// 装饰件
// ══════════════════════════════════════════════════════════

/** 四角 L 形角标 */
function CornerBrackets({ inset = 9, size = 11, color, lit }: {
  inset?: number; size?: number; color: string; lit?: boolean
}) {
  const common: React.CSSProperties = {
    position: 'absolute', width: size, height: size, pointerEvents: 'none',
    borderColor: color, transition: 'all 0.35s ease',
  }
  return (
    <>
      <span style={{ ...common, top: inset, left: inset, borderTop: '1.5px solid', borderLeft: '1.5px solid', transform: lit ? 'translate(-2px,-2px)' : 'none' }} />
      <span style={{ ...common, top: inset, right: inset, borderTop: '1.5px solid', borderRight: '1.5px solid', transform: lit ? 'translate(2px,-2px)' : 'none' }} />
      <span style={{ ...common, bottom: inset, left: inset, borderBottom: '1.5px solid', borderLeft: '1.5px solid', transform: lit ? 'translate(-2px,2px)' : 'none' }} />
      <span style={{ ...common, bottom: inset, right: inset, borderBottom: '1.5px solid', borderRight: '1.5px solid', transform: lit ? 'translate(2px,2px)' : 'none' }} />
    </>
  )
}

/** 顶部玻璃横带 */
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
      position: 'absolute', top: 0, left: 0, right: 0, height: 62, zIndex: 30,
      display: 'flex', alignItems: 'center', gap: 18, padding: '0 30px',
      background: 'linear-gradient(180deg, rgba(4,20,32,0.86), rgba(3,14,24,0.62))',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(6,182,212,0.22)',
      boxShadow: '0 10px 34px -18px rgba(0,0,0,0.9)',
      animation: 'libTopIn 0.55s ease both',
    }}>
      <style>{`
        @keyframes libTopIn { from { opacity: 0; transform: translateY(-100%); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* 返回主页 */}
      {onExit && (
        <button
          onClick={onExit}
          className="cursor-pointer"
          style={{
            display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
            padding: '6px 13px 6px 10px', borderRadius: 8,
            background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.2)',
            color: 'rgba(200,230,245,0.72)', fontSize: 11.5, letterSpacing: '0.12em',
            fontFamily: 'inherit', transition: 'all 0.3s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(6,182,212,0.16)'
            e.currentTarget.style.borderColor = 'rgba(103,232,249,0.45)'
            e.currentTarget.style.color = '#eaf6ff'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(6,182,212,0.06)'
            e.currentTarget.style.borderColor = 'rgba(6,182,212,0.2)'
            e.currentTarget.style.color = 'rgba(200,230,245,0.72)'
          }}
        >
          ◂ 主页
        </button>
      )}

      {/* 六边形馆徽 */}
      <div style={{ position: 'relative', width: 30, height: 30, flexShrink: 0 }}>
        <svg viewBox="0 0 40 40" width="30" height="30" fill="none">
          <path d="M20 3 L34 11.5 V28.5 L20 37 L6 28.5 V11.5 Z" stroke="rgba(103,232,249,0.75)" strokeWidth="1.6" />
          <path d="M20 11 L27 15 V23 L20 27 L13 23 V15 Z" stroke="rgba(103,232,249,0.4)" strokeWidth="1.2" />
          <circle cx="20" cy="19" r="2.2" fill="#a5f3fc" />
        </svg>
        <span style={{
          position: 'absolute', inset: -4, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.28), transparent 68%)',
          filter: 'blur(5px)', pointerEvents: 'none',
        }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexShrink: 0 }}>
        <span style={{
          fontSize: 21, fontWeight: 700, letterSpacing: '0.3em', textIndent: '0.3em',
          color: '#eaf6ff', fontFamily: '"Noto Serif SC", "SimSun", serif',
          textShadow: '0 0 20px rgba(6,182,212,0.45)',
        }}>大书库</span>
        <span style={{ fontSize: 9.5, letterSpacing: '0.3em', color: 'rgba(6,182,212,0.55)', fontFamily: 'monospace' }}>
          GRAND ARCHIVE
        </span>
      </div>

      {level === 2 && (
        <>
          <span style={{ width: 1, height: 22, background: 'rgba(6,182,212,0.22)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={onBack}
              className="cursor-pointer"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '5px 12px 5px 9px', borderRadius: 7,
                background: 'rgba(6,182,212,0.07)', border: '1px solid rgba(6,182,212,0.22)',
                color: 'rgba(200,230,245,0.75)', fontSize: 11.5, letterSpacing: '0.1em',
                fontFamily: 'inherit', transition: 'all 0.3s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(6,182,212,0.16)'
                e.currentTarget.style.borderColor = 'rgba(103,232,249,0.45)'
                e.currentTarget.style.color = '#eaf6ff'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(6,182,212,0.07)'
                e.currentTarget.style.borderColor = 'rgba(6,182,212,0.22)'
                e.currentTarget.style.color = 'rgba(200,230,245,0.75)'
              }}
            >
              ◂ 总目
            </button>
            <span style={{ fontSize: 13, letterSpacing: '0.14em', color: '#eaf6ff', fontFamily: '"Noto Serif SC", serif' }}>
              {title}
            </span>
          </div>
        </>
      )}

      <div style={{ flex: 1 }} />

      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        width: 226, padding: '7px 13px', borderRadius: 8,
        background: 'rgba(2,12,20,0.6)', border: '1px solid rgba(6,182,212,0.2)',
      }}>
        <span style={{ fontSize: 12, color: 'rgba(6,182,212,0.55)' }}>⌕</span>
        <input
          value={query ?? ''}
          onChange={e => onQuery?.(e.target.value)}
          placeholder="检索词条 / 关键词"
          style={{
            flex: 1, background: 'none', border: 'none', outline: 'none',
            color: 'rgba(220,240,255,0.85)', fontSize: 11.5, letterSpacing: '0.06em',
            fontFamily: 'monospace',
          }}
        />
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0,
        fontSize: 10, letterSpacing: '0.16em', color: 'rgba(6,182,212,0.5)',
        fontFamily: 'monospace',
      }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#22d3ee', boxShadow: '0 0 7px #22d3ee' }} />
        {TOTAL_VOLUMES} 卷 / {CATEGORIES.length} 类
      </div>
    </div>
  )
}

/** 底部状态栏 */
function StatusBar({ items }: { items: string[] }) {
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: 34, zIndex: 30,
      display: 'flex', alignItems: 'center', gap: 22, padding: '0 30px',
      background: 'linear-gradient(0deg, rgba(4,18,30,0.86), rgba(3,14,24,0.5))',
      borderTop: '1px solid rgba(6,182,212,0.16)',
      fontSize: 9.5, letterSpacing: '0.2em', color: 'rgba(6,182,212,0.42)',
      fontFamily: 'monospace',
    }}>
      {items.map((t, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          {i > 0 && <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(103,232,249,0.3)' }} />}
          {t}
        </span>
      ))}
      <span style={{ flex: 1 }} />
      <span>SESSION AUTHORIZED</span>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(34,211,238,0.7)', boxShadow: '0 0 6px rgba(34,211,238,0.8)' }} />
    </div>
  )
}

/** 左侧竖排装饰轨 */
function SideRail({ text }: { text: string }) {
  return (
    <div style={{
      position: 'absolute', left: 18, top: 92, bottom: 52, width: 22, zIndex: 20,
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
      pointerEvents: 'none',
    }}>
      <span style={{ width: 1, flex: '0 0 34px', background: 'linear-gradient(180deg, transparent, rgba(6,182,212,0.4))' }} />
      <span style={{
        writingMode: 'vertical-rl', fontSize: 9.5, letterSpacing: '0.4em',
        color: 'rgba(6,182,212,0.38)', fontFamily: 'monospace', whiteSpace: 'nowrap',
      }}>{text}</span>
      <span style={{ width: 1, flex: 1, background: 'linear-gradient(180deg, rgba(6,182,212,0.4), rgba(6,182,212,0.06) 70%, transparent)' }} />
    </div>
  )
}

// ══════════════════════════════════════════════════════════
// 一级：主词条「档案夹」
//   视觉结构（自后向前）：立体底座 → 夹背板 → 夹前板(标签页 + 卷宗面)
//   默认平置正对屏幕；悬停时标签亮起、夹体微抬、底座辉光增强
// ══════════════════════════════════════════════════════════
function HeadwordCard({ cat, delay, onOpen }: {
  cat: ArchiveCategory; delay: number; onOpen: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const lit = hovered

  return (
    <div
      onClick={onOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        height: '100%', minHeight: 132,
        cursor: 'pointer',
        perspective: '900px',
        perspectiveOrigin: '50% 100%',
        animation: `libCardIn 0.7s ${delay}s cubic-bezier(0.2,0.8,0.3,1.05) both`,
      }}
    >
      {/* ── 立体底座（3D 承台） ── */}
      {/* 底座阴影（下沉） */}
      <div style={{
        position: 'absolute', left: '2%', right: '2%', bottom: -10, height: 16,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at 50% 35%, rgba(4,40,60,0.75), rgba(2,10,18,0.55) 62%, transparent 100%)',
        filter: 'blur(7px)',
        opacity: lit ? 1 : 0.8,
        transition: 'opacity 0.4s ease',
        pointerEvents: 'none',
      }} />
      {/* 底座厚度面（前沿） */}
      <div style={{
        position: 'absolute', left: '7%', right: '7%', bottom: -3, height: 7,
        borderRadius: '0 0 6px 6px',
        background: lit
          ? 'linear-gradient(180deg, rgba(10,58,80,0.95), rgba(4,20,32,0.98))'
          : 'linear-gradient(180deg, rgba(7,42,60,0.9), rgba(3,14,24,0.95))',
        boxShadow: lit
          ? '0 0 20px -4px rgba(6,182,212,0.7), 0 6px 14px rgba(0,0,0,0.7)'
          : '0 5px 12px rgba(0,0,0,0.65)',
        borderLeft: '1px solid rgba(6,182,212,0.3)',
        borderRight: '1px solid rgba(6,182,212,0.3)',
        borderBottom: '1px solid rgba(6,182,212,0.35)',
        transition: 'all 0.4s ease',
        pointerEvents: 'none',
      }} />
      {/* 底座顶面高光 */}
      <div style={{
        position: 'absolute', left: '7%', right: '7%', bottom: 3, height: 1,
        background: lit
          ? 'linear-gradient(90deg, transparent, rgba(140,238,255,0.85), transparent)'
          : 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)',
        transition: 'all 0.4s ease',
        pointerEvents: 'none',
      }} />

      {/* ── 夹体（抬起 + 前倾，投影随悬停加深） ── */}
      <div style={{
        position: 'absolute', inset: '14px 0 10px 0',
        transformStyle: 'preserve-3d',
        transform: lit
          ? 'translateY(-9px) rotateX(5deg) translateZ(30px)'
          : 'translateY(0) rotateX(2deg)',
        transition: 'transform 0.45s cubic-bezier(0.2,0.8,0.3,1.1)',
        filter: lit
          ? 'drop-shadow(0 20px 22px rgba(0,0,0,0.85)) drop-shadow(0 0 22px rgba(6,182,212,0.28))'
          : 'drop-shadow(0 12px 16px rgba(0,0,0,0.8))',
      }}>
        {/* 夹背板（错位的后层，形成厚度） */}
        <div style={{
          position: 'absolute', inset: 0,
          top: 7, left: 5, right: -4,
          borderRadius: 10,
          background: 'linear-gradient(170deg, #061f2f 0%, #020c14 100%)',
          border: '1px solid rgba(6,182,212,0.22)',
          boxShadow: '0 12px 26px -14px rgba(0,0,0,0.85)',
        }} />

        {/* 标签页（文件夹凸出的顶签） */}
        <div style={{
          position: 'absolute', top: -13, left: 0,
          width: '46%', height: 22,
          borderRadius: '7px 9px 0 0',
          background: lit
            ? 'linear-gradient(180deg, rgba(14,66,90,0.98), rgba(9,44,62,0.98))'
            : 'linear-gradient(180deg, rgba(9,48,68,0.96), rgba(6,32,46,0.96))',
          border: lit ? '1px solid rgba(103,232,249,0.75)' : '1px solid rgba(6,182,212,0.42)',
          borderBottom: 'none',
          boxShadow: lit
            ? '0 0 22px -6px rgba(6,182,212,0.65), inset 0 1px 0 rgba(165,243,252,0.28)'
            : 'inset 0 1px 0 rgba(165,243,252,0.12)',
          transition: 'all 0.4s ease',
          display: 'flex', alignItems: 'center', paddingLeft: 12,
        }}>
          <span style={{
            fontSize: 12.5, fontFamily: 'monospace', letterSpacing: '0.14em', fontWeight: 600,
            color: lit ? 'rgba(242,214,124,1)' : 'rgba(212,175,55,0.82)',
            textShadow: lit ? '0 0 12px rgba(212,175,55,0.6)' : 'none',
            transition: 'all 0.4s ease',
          }}>{cat.code}</span>
        </div>

        {/* 夹前板（卷宗面） */}
        <div style={{
          position: 'absolute', inset: 0, top: 7,
          borderRadius: '4px 11px 11px 11px',
          overflow: 'hidden',
          background: lit
            ? 'radial-gradient(ellipse at 34% 22%, rgba(10,72,100,0.6), transparent 68%), linear-gradient(168deg, #0c3850 0%, #04141f 100%)'
            : 'radial-gradient(ellipse at 34% 22%, rgba(8,60,86,0.5), transparent 68%), linear-gradient(168deg, #092e42 0%, #04121c 100%)',
          border: lit ? '1px solid rgba(103,232,249,0.8)' : '1px solid rgba(6,182,212,0.42)',
          backdropFilter: 'blur(12px)',
          boxShadow: lit
            ? '0 0 44px -12px rgba(6,182,212,0.7), 0 22px 40px -22px rgba(0,0,0,0.9), inset 0 1px 0 rgba(200,248,255,0.3)'
            : '0 14px 30px -20px rgba(0,0,0,0.85), inset 0 1px 0 rgba(165,243,252,0.14)',
          transition: 'all 0.45s ease',
        }}>
          {/* 内描边 */}
          <div style={{
            position: 'absolute', inset: 5, borderRadius: 8, pointerEvents: 'none',
            border: lit ? '1px solid rgba(165,243,252,0.26)' : '1px solid rgba(165,243,252,0.11)',
            transition: 'all 0.45s ease',
          }} />
          {/* 折角三角（卷宗标记） */}
          <div style={{
            position: 'absolute', top: 0, right: 0, width: 30, height: 30, pointerEvents: 'none',
            background: `repeating-linear-gradient(135deg, rgba(6,182,212,${lit ? 0.16 : 0.07}) 0 1px, transparent 1px 6px)`,
            clipPath: 'polygon(100% 0, 100% 100%, 0 0)',
            transition: 'all 0.45s ease',
          }} />
          <CornerBrackets inset={9} size={9} color={lit ? 'rgba(103,232,249,0.8)' : 'rgba(6,182,212,0.32)'} lit={lit} />

          {/* 卷宗面内容：纹章 + 标题 */}
          <div style={{
            position: 'relative', height: '100%',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '10px 12px 12px',
          }}>
            <span style={{
              fontSize: 26, lineHeight: 1,
              color: lit ? '#dcfaff' : 'rgba(140,240,255,0.8)',
              textShadow: lit ? '0 0 28px rgba(6,182,212,1)' : '0 0 16px rgba(6,182,212,0.42)',
              transform: lit ? 'translateZ(18px) scale(1.06)' : 'none',
              transition: 'all 0.45s ease',
            }}>{cat.glyph}</span>

            <span style={{
              marginTop: 10, fontSize: 18, fontWeight: 700, letterSpacing: '0.16em',
              color: '#eaf6ff', fontFamily: '"Noto Serif SC", "SimSun", serif',
              textShadow: lit ? '0 0 18px rgba(6,182,212,0.6)' : 'none',
              transition: 'all 0.4s ease',
            }}>{cat.name}</span>

            <span style={{
              marginTop: 8, height: 1, width: lit ? 74 : 34,
              background: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.72), transparent)',
              transition: 'width 0.5s ease',
            }} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════
// 二级：条目卡
// ══════════════════════════════════════════════════════════
function EntryCard({ code, title, group, delay }: {
  code: string; title: string; group: string; delay: number
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        padding: '15px 17px',
        borderRadius: 11,
        cursor: 'pointer',
        minHeight: 126,
        display: 'flex', flexDirection: 'column',
        background: hovered
          ? 'radial-gradient(ellipse at 26% 14%, rgba(6,182,212,0.18), transparent 64%), linear-gradient(168deg, #072133 0%, #04121c 100%)'
          : 'linear-gradient(168deg, #051927 0%, #040f18 100%)',
        border: hovered ? '1px solid rgba(103,232,249,0.5)' : '1px solid rgba(6,182,212,0.16)',
        boxShadow: hovered
          ? '0 0 30px -8px rgba(6,182,212,0.5), 0 18px 32px -16px rgba(0,0,0,0.7)'
          : '0 12px 24px -16px rgba(0,0,0,0.6)',
        transform: hovered ? 'translateY(-5px)' : 'none',
        transition: 'all 0.32s ease',
        animation: `libEntryIn 0.5s ${delay}s ease both`,
      }}
    >
      <CornerBrackets inset={7} size={8} color={hovered ? 'rgba(103,232,249,0.8)' : 'rgba(6,182,212,0.3)'} lit={hovered} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 9 }}>
        <span style={{
          fontSize: 10.5, fontFamily: 'monospace', letterSpacing: '0.1em',
          color: hovered ? 'rgba(238,210,120,0.95)' : 'rgba(212,175,55,0.62)',
          transition: 'color 0.3s ease',
        }}>{code}</span>
        <span style={{
          fontSize: 9.5, letterSpacing: '0.1em',
          color: hovered ? 'rgba(150,225,248,0.95)' : 'rgba(118,196,222,0.7)',
          transition: 'color 0.3s ease',
        }}>{group}</span>
      </div>

      <div style={{
        fontSize: 15.5, fontWeight: 500, letterSpacing: '0.06em', lineHeight: 1.55,
        color: hovered ? '#ffffff' : 'rgba(222,240,252,0.88)',
        fontFamily: '"Noto Serif SC", "SimSun", serif',
        textShadow: hovered ? '0 0 12px rgba(6,182,212,0.4)' : 'none',
        transition: 'all 0.3s ease',
      }}>{title}</div>

      <div style={{ flex: 1 }} />
      <div style={{
        marginTop: 10, height: 1,
        background: hovered
          ? 'linear-gradient(90deg, rgba(103,232,249,0.5), transparent)'
          : 'linear-gradient(90deg, rgba(6,182,212,0.14), transparent)',
        transition: 'all 0.35s ease',
      }} />
    </div>
  )
}

/** 左侧分组索引项 */
function GroupItem({ label, count, active, onClick }: {
  label: string; count: number; active: boolean; onClick: () => void
}) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer"
      style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '7px 10px', borderRadius: 7, marginBottom: 3,
        fontSize: 13, letterSpacing: '0.05em',
        color: active ? '#eaf9ff' : 'rgba(182,212,232,0.62)',
        background: active ? 'rgba(6,182,212,0.13)' : 'transparent',
        borderLeft: active ? '2px solid rgba(103,232,249,0.7)' : '2px solid transparent',
        transition: 'all 0.25s ease',
      }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.color = 'rgba(225,242,255,0.88)' }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.color = 'rgba(182,212,232,0.62)' }}
    >
      <span>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(6,182,212,0.5)' }}>{count}</span>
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
        radial-gradient(ellipse at 18% -8%, rgba(6,44,66,0.5) 0%, transparent 56%),
        radial-gradient(ellipse at 84% 108%, rgba(4,22,38,0.5) 0%, transparent 56%),
        #030a12
      `,
    }}>
      <style>{`
        /* 文件夹入场：自后上方落下并轻微回弹 */
        @keyframes libCardIn {
          0%   { opacity: 0; transform: translateZ(-110px) translateY(-34px) rotateX(16deg); }
          62%  { opacity: 1; transform: translateZ(10px) translateY(3px) rotateX(-2deg); }
          100% { opacity: 1; transform: translateZ(0) translateY(0) rotateX(0deg); }
        }
        @keyframes libEntryIn {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes libSweep {
          from { transform: translateX(-130%) skewX(-13deg); }
          to   { transform: translateX(2%) skewX(-13deg); }
        }
        @keyframes libScan {
          0%   { transform: translateY(-12%); opacity: 0; }
          12%  { opacity: 0.5; }
          88%  { opacity: 0.5; }
          100% { transform: translateY(112%); opacity: 0; }
        }
        @keyframes libFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes libRiseIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

        /* ── 背景科幻动画 ── */
        /* 星海漂移：位移量与 background-size 严格相等，无缝循环 */
        @keyframes libStarDrift  { from { transform: translate3d(0,0,0); }    to { transform: translate3d(0,-200px,0); } }
        @keyframes libStarDriftX { from { transform: translate3d(0,0,0); }    to { transform: translate3d(-300px,-150px,0); } }
        @keyframes libTwinkle    { 0%,100% { opacity: 0.22; } 50% { opacity: 0.62; } }
        /* 数据流：自上方下落的长光条 */
        @keyframes libDataFall {
          0%   { transform: translateY(-30vh); opacity: 0; }
          14%  { opacity: 0.85; }
          86%  { opacity: 0.5; }
          100% { transform: translateY(118vh); opacity: 0; }
        }
        /* 全息环：正反慢转 */
        @keyframes libSpinSlow { from { transform: translate(-50%,-50%) rotate(0deg); }   to { transform: translate(-50%,-50%) rotate(360deg); } }
        @keyframes libSpinRev  { from { transform: translate(-50%,-50%) rotate(360deg); } to { transform: translate(-50%,-50%) rotate(0deg); } }
        /* 雷达扫掠 */
        @keyframes libRadar { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        /* 栅格脉冲：一道缓慢下行的亮带 */
        @keyframes libGridPulse {
          0%   { transform: translateY(-6%); opacity: 0; }
          10%  { opacity: 0.42; }
          90%  { opacity: 0.42; }
          100% { transform: translateY(106%); opacity: 0; }
        }

        .lib-scroll::-webkit-scrollbar { width: 6px; }
        .lib-scroll::-webkit-scrollbar-thumb { background: rgba(6,182,212,0.25); border-radius: 3px; }
        .lib-scroll::-webkit-scrollbar-track { background: transparent; }
        /* 动画适配：窄屏 / 矮屏关闭重装饰层，只留星海 */
        @media (max-height: 620px), (max-width: 900px) {
          .lib-scan, .lib-data, .lib-ring, .lib-radar, .lib-gridpulse { display: none; }
        }
        /* 无障碍：用户偏好减少动效时关闭所有装饰动画 */
        @media (prefers-reduced-motion: reduce) {
          .lib-scan, .lib-sweep, .lib-data, .lib-ring, .lib-radar,
          .lib-gridpulse, .lib-stars, .lib-twinkle {
            animation: none !important;
          }
        }
      `}</style>

      {/* 背景栅格 */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: `
          linear-gradient(rgba(6,182,212,0.055) 1px, transparent 1px),
          linear-gradient(90deg, rgba(6,182,212,0.055) 1px, transparent 1px)
        `,
        backgroundSize: '48px 48px',
        maskImage: 'radial-gradient(ellipse at 50% 42%, black 12%, transparent 76%)',
        WebkitMaskImage: 'radial-gradient(ellipse at 50% 42%, black 12%, transparent 76%)',
      }} />

      {/* ── 星海（三层视差：远层慢 / 近层快 / 闪烁层） ── */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {/* 远层：细密微星，缓慢上行 */}
        <div className="lib-stars" style={{
          position: 'absolute', inset: '-200px 0 0 0',
          backgroundImage: `
            radial-gradient(1px 1px at 20px 30px, rgba(180,225,250,0.55), transparent),
            radial-gradient(1px 1px at 90px 120px, rgba(200,238,255,0.45), transparent),
            radial-gradient(1.2px 1.2px at 150px 60px, rgba(190,232,252,0.5), transparent),
            radial-gradient(1px 1px at 60px 170px, rgba(180,225,250,0.4), transparent),
            radial-gradient(1px 1px at 130px 190px, rgba(200,238,255,0.42), transparent)
          `,
          backgroundSize: '200px 200px',
          backgroundRepeat: 'repeat',
          animation: 'libStarDrift 70s linear infinite',
        }} />
        {/* 近层：稍亮、斜向漂移（深度视差） */}
        <div className="lib-stars" style={{
          position: 'absolute', inset: '-150px -300px 0 0',
          backgroundImage: `
            radial-gradient(1.4px 1.4px at 45px 80px, rgba(210,242,255,0.75), transparent),
            radial-gradient(1.6px 1.6px at 200px 40px, rgba(220,246,255,0.6), transparent),
            radial-gradient(1.3px 1.3px at 150px 210px, rgba(200,238,255,0.55), transparent)
          `,
          backgroundSize: '300px 300px',
          backgroundRepeat: 'repeat',
          animation: 'libStarDriftX 95s linear infinite',
          opacity: 0.75,
        }} />
        {/* 闪烁层：整层呼吸明灭（廉价地制造"活"的星海） */}
        <div className="lib-twinkle" style={{
          position: 'absolute', inset: 0,
          backgroundImage: `
            radial-gradient(2px 2px at 30% 18%, rgba(165,243,252,0.8), transparent),
            radial-gradient(2.4px 2.4px at 72% 44%, rgba(200,248,255,0.7), transparent),
            radial-gradient(2px 2px at 16% 76%, rgba(165,243,252,0.6), transparent),
            radial-gradient(2.2px 2.2px at 88% 82%, rgba(200,248,255,0.65), transparent)
          `,
          animation: 'libTwinkle 7s ease-in-out infinite',
        }} />
      </div>

      {/* ── 数据流（下落光条） ── */}
      {[
        { l: 5,  h: 150, d: 11, delay: -2,  w: 1.5 },
        { l: 14, h: 210, d: 14, delay: -7,  w: 1 },
        { l: 27, h: 120, d: 9,  delay: -4,  w: 1.5 },
        { l: 38, h: 175, d: 13, delay: -11, w: 1 },
        { l: 52, h: 140, d: 10, delay: -5,  w: 1.5 },
        { l: 63, h: 195, d: 15, delay: -9,  w: 1 },
        { l: 76, h: 165, d: 12, delay: -1,  w: 1.5 },
        { l: 87, h: 130, d: 9,  delay: -6,  w: 1 },
        { l: 95, h: 190, d: 14, delay: -12, w: 1.5 },
      ].map((s, i) => (
        <div key={i} className="lib-data" style={{
          position: 'absolute', left: `${s.l}%`, top: 0, width: s.w, height: s.h,
          background: 'linear-gradient(180deg, transparent, rgba(103,232,249,0.75) 45%, rgba(190,248,255,0.95) 74%, transparent)',
          boxShadow: '0 0 14px rgba(6,182,212,0.75)',
          animation: `libDataFall ${s.d}s linear infinite`,
          animationDelay: `${s.delay}s`,
          pointerEvents: 'none',
        }} />
      ))}

      {/* ── 全息环（墙后正反慢转；低透明度 + 下移环心，避免穿字与压卡） ── */}
      <div className="lib-ring" style={{
        position: 'absolute', left: '50%', top: '62%',
        width: 'min(62vw, 900px)', aspectRatio: '1 / 1',
        borderRadius: '50%',
        border: '1px dashed rgba(103,232,249,0.13)',
        animation: 'libSpinSlow 90s linear infinite',
        pointerEvents: 'none',
      }} />
      <div className="lib-ring" style={{
        position: 'absolute', left: '50%', top: '62%',
        width: 'min(46vw, 680px)', aspectRatio: '1 / 1',
        borderRadius: '50%',
        border: '1px solid rgba(6,182,212,0.1)',
        boxShadow: 'inset 0 0 70px -30px rgba(6,182,212,0.3)',
        animation: 'libSpinRev 120s linear infinite',
        pointerEvents: 'none',
      }} />

      {/* ── 雷达扫掠（右下角，内缩避免贴边） ── */}
      <div className="lib-radar" style={{
        position: 'absolute', right: '7.5%', bottom: '14%',
        width: 168, height: 168, pointerEvents: 'none', opacity: 0.6,
      }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '1px solid rgba(6,182,212,0.22)' }} />
        <div style={{ position: 'absolute', inset: 54, borderRadius: '50%', border: '1px solid rgba(6,182,212,0.14)' }} />
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          background: 'conic-gradient(from 0deg, rgba(6,182,212,0.38), transparent 26%)',
          animation: 'libRadar 9s linear infinite',
          maskImage: 'radial-gradient(circle, black 62%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(circle, black 62%, transparent 100%)',
        }} />
      </div>

      {/* ── 栅格脉冲（一道缓慢下行的亮带） ── */}
      <div className="lib-gridpulse" style={{
        position: 'absolute', left: 0, right: 0, top: 0, height: '26vh',
        background: 'linear-gradient(180deg, transparent, rgba(6,182,212,0.07) 40%, rgba(103,232,249,0.1) 60%, transparent)',
        animation: 'libGridPulse 17s ease-in-out infinite',
        pointerEvents: 'none',
      }} />

      {/* 扫描线 */}
      <div className="lib-scan" style={{
        position: 'absolute', left: 0, right: 0, top: 0, height: 190, pointerEvents: 'none',
        background: 'linear-gradient(180deg, transparent, rgba(6,182,212,0.055), transparent)',
        animation: 'libScan 13s linear infinite',
      }} />

      {/* 页框四角 */}
      <div style={{ position: 'absolute', inset: 12, pointerEvents: 'none' }}>
        <CornerBrackets inset={0} size={20} color="rgba(6,182,212,0.28)" />
      </div>

      <TopBar level={current ? 2 : 1} title={current?.name} onBack={back} onExit={onExit} query={query} onQuery={setQuery} />
      <SideRail text={current ? `ARCHIVE ${current.code} · ${current.en}` : 'IMPERIAL ARCHIVE INDEX · M34'} />

      {sweeping && (
        <div className="lib-sweep" style={{
          position: 'fixed', inset: '-10% -22%', zIndex: 60, pointerEvents: 'none',
          background: 'linear-gradient(101deg, transparent 0%, rgba(6,182,212,0.26) 32%, rgba(2,10,18,0.96) 57%, rgba(2,10,18,0.99) 100%)',
          animation: 'libSweep 0.66s cubic-bezier(0.7,0,0.3,1) both',
        }} />
      )}

      {current === null ? (
        /* ══════ 一级：主词条墙（正对屏幕 · 尺寸封顶 · 居中） ══════ */
        <div style={{
          position: 'absolute', inset: 0,
          paddingTop: 62, paddingBottom: 34,
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          gap: 'clamp(10px, 1.6vh, 18px)',
          animation: 'libFadeIn 0.5s ease both',
        }}>
          {/* 墙后光池 */}
          <div style={{
            position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
            width: 'min(88%, 1620px)', height: 'min(84%, 680px)', pointerEvents: 'none',
            background: 'radial-gradient(ellipse at center, rgba(8,74,106,0.4), rgba(4,30,48,0.15) 52%, transparent 72%)',
            filter: 'blur(34px)',
          }} />

          {/* 题额 */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18,
            flexShrink: 0,
          }}>
            <span style={{ width: 84, height: 1, background: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.5))' }} />
            <span style={{ fontSize: 11.5, letterSpacing: '0.42em', textIndent: '0.42em', color: 'rgba(120,215,240,0.9)', fontFamily: 'monospace', textShadow: '0 0 10px rgba(6,182,212,0.5), 0 1px 3px rgba(0,0,0,0.8)' }}>
              帝国档案总目
            </span>
            <span style={{
              width: 7, height: 7, transform: 'rotate(45deg)',
              background: 'linear-gradient(135deg, #e8c96a, #b8862b)',
              boxShadow: '0 0 12px rgba(212,175,55,0.6)',
            }} />
            <span style={{ fontSize: 11, letterSpacing: '0.3em', color: 'rgba(6,182,212,0.5)', fontFamily: 'monospace' }}>
              {CATEGORIES.length} 类 · {TOTAL_VOLUMES} 卷
            </span>
            <span style={{ width: 84, height: 1, background: 'linear-gradient(90deg, rgba(103,232,249,0.5), transparent)' }} />
          </div>

          {/* ── 档案墙背板：随窗口缩放，但设上限（大屏不撑满） ── */}
          <div style={{
            position: 'relative',
            flexShrink: 0,
            width: 'min(94vw, 1780px)',
            height: 'min(78vh, 650px)',
            margin: '0 auto',
            padding: 'clamp(16px, 2vh, 26px) clamp(18px, 2.2vw, 34px) clamp(12px, 1.6vh, 18px)',
            borderRadius: 20,
            background: `
              radial-gradient(ellipse at 50% 0%, rgba(8,52,74,0.4), transparent 62%),
              linear-gradient(170deg, rgba(5,26,40,0.72), rgba(3,14,24,0.8))
            `,
            border: '1px solid rgba(6,182,212,0.24)',
            boxShadow: `
              inset 0 0 90px -34px rgba(6,182,212,0.32),
              0 34px 70px -34px rgba(0,0,0,0.85),
              0 0 60px -24px rgba(6,182,212,0.3)
            `,
            backdropFilter: 'blur(10px)',
            display: 'flex', flexDirection: 'column',
          }}>
            {/* 墙板内框 */}
            <div style={{
              position: 'absolute', inset: 9, borderRadius: 14, pointerEvents: 'none',
              border: '1px solid rgba(165,243,252,0.1)',
            }} />
            <CornerBrackets inset={16} size={22} color="rgba(6,182,212,0.5)" />

            {/* 墙内竖排标尺（左） */}
            <div style={{
              position: 'absolute', left: 14, top: 44, bottom: 40, width: 1,
              background: 'linear-gradient(180deg, transparent, rgba(6,182,212,0.35) 20%, rgba(6,182,212,0.35) 80%, transparent)',
            }} />
            {/* 墙内竖排标尺（右） */}
            <div style={{
              position: 'absolute', right: 14, top: 44, bottom: 40, width: 1,
              background: 'linear-gradient(180deg, transparent, rgba(6,182,212,0.35) 20%, rgba(6,182,212,0.35) 80%, transparent)',
            }} />

            {/* 词条夹：4×2 网格，铺满墙板（7 张 = 4 + 3） */}
            <div style={{
              flex: 1, minHeight: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
              gap: 'clamp(18px, 2.2vw, 40px)',
              padding: '0 clamp(4px, 0.8vw, 12px)',
              marginBottom: 26,
            }}>
              {CATEGORIES.map((c, i) => (
                <HeadwordCard key={c.id} cat={c} delay={0.08 + i * 0.06} onOpen={() => openCategory(c.id)} />
              ))}
            </div>

            {/* 墙底机读行（贴墙板底内缘） */}
            <div style={{
              position: 'absolute', left: 26, right: 26, bottom: 11,
              display: 'flex', alignItems: 'center', gap: 16,
              fontSize: 9, letterSpacing: '0.22em', color: 'rgba(110,190,215,0.62)',
              fontFamily: 'monospace', pointerEvents: 'none',
            }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(34,211,238,0.7)', boxShadow: '0 0 6px rgba(34,211,238,0.8)' }} />
              <span>ARCHIVE INDEX · IMPERIAL RECORDS</span>
              <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(6,182,212,0.2), transparent)' }} />
              <span>EST. M34</span>
            </div>
          </div>
        </div>
      ) : (
        /* ══════ 二级：分类词条索引 ══════ */
        <div style={{
          position: 'absolute', inset: 0,
          paddingTop: 62, paddingBottom: 34,
          display: 'flex', minHeight: 0,
          animation: 'libRiseIn 0.5s ease both',
        }}>
          {/* 左：分组索引 */}
          <div className="lib-scroll" style={{
            width: 218, flexShrink: 0, overflowY: 'auto',
            padding: '22px 14px 20px 34px',
            borderRight: '1px solid rgba(6,182,212,0.12)',
          }}>
            <div style={{
              fontSize: 9.5, letterSpacing: '0.24em', fontFamily: 'monospace',
              color: 'rgba(120,200,228,0.72)', marginBottom: 12,
            }}>分类索引 / INDEX</div>

            <GroupItem label="全部条目" count={categoryVolumes(current)} active={activeGroup === null} onClick={() => setActiveGroup(null)} />
            {current.groups.map(g => (
              <GroupItem key={g.id} label={g.name} count={g.entries.length} active={activeGroup === g.id} onClick={() => setActiveGroup(g.id)} />
            ))}

            <div style={{ margin: '26px 0 18px', height: 1, background: 'linear-gradient(90deg, rgba(6,182,212,0.24), transparent)' }} />
            <div style={{
              fontSize: 9.5, letterSpacing: '0.24em', fontFamily: 'monospace',
              color: 'rgba(120,200,228,0.72)', marginBottom: 13,
            }}>其他分类 / OTHERS</div>
            {CATEGORIES.filter(c => c.id !== current.id).map(c => (
              <div
                key={c.id}
                onClick={() => openCategory(c.id)}
                className="cursor-pointer"
                style={{
                  display: 'flex', justifyContent: 'space-between',
                  padding: '6px 10px', borderRadius: 7, marginBottom: 2,
                  fontSize: 12.5, letterSpacing: '0.05em',
                  color: 'rgba(170,202,224,0.5)', transition: 'all 0.25s ease',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = 'rgba(225,242,255,0.9)'
                  e.currentTarget.style.background = 'rgba(6,182,212,0.07)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'rgba(170,202,224,0.5)'
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <span>{c.name}</span>
                <span style={{ fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(212,175,55,0.5)' }}>{c.code}</span>
              </div>
            ))}
          </div>

          {/* 右：词条网格 */}
          <div className="lib-scroll" style={{ flex: 1, overflowY: 'auto', padding: '22px 34px 24px 28px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 6 }}>
              <span style={{ fontSize: 30, lineHeight: 1, color: 'rgba(103,232,249,0.6)', textShadow: '0 0 18px rgba(6,182,212,0.5)' }}>
                {current.glyph}
              </span>
              <div>
                <div style={{
                  fontSize: 23, fontWeight: 700, letterSpacing: '0.2em',
                  color: '#eaf6ff', fontFamily: '"Noto Serif SC", "SimSun", serif',
                  textShadow: '0 0 20px rgba(6,182,212,0.4)',
                }}>{current.name}</div>
                <div style={{
                  marginTop: 4, fontSize: 9.5, letterSpacing: '0.28em',
                  color: 'rgba(6,182,212,0.5)', fontFamily: 'monospace',
                }}>{current.code} · {current.en} · {categoryVolumes(current)} 卷</div>
              </div>
              <span style={{ flex: 1 }} />
              {activeGroup && (
                <span style={{ fontSize: 11, letterSpacing: '0.12em', color: 'rgba(238,210,120,0.8)' }}>
                  / {current.groups.find(g => g.id === activeGroup)?.name}
                </span>
              )}
            </div>
            <div style={{
              marginTop: 14, height: 1,
              background: 'linear-gradient(90deg, rgba(103,232,249,0.42), rgba(6,182,212,0.1) 50%, transparent)',
            }} />

            {searched.length === 0 ? (
              <div style={{
                marginTop: 46, textAlign: 'center',
                fontSize: 12, letterSpacing: '0.2em', color: 'rgba(6,182,212,0.42)',
                fontFamily: 'monospace',
              }}>NO RECORD FOUND</div>
            ) : (
              <div style={{
                marginTop: 18,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(232px, 1fr))',
                gap: 14,
              }}>
                {searched.map(({ g, e }, i) => (
                  <EntryCard
                    key={`${g.id}-${e.title}`}
                    code={`${current.char}·${String(i + 1).padStart(3, '0')}`}
                    title={e.title}
                    group={g.name}
                    delay={0.04 + i * 0.035}
                  />
                ))}
              </div>
            )}
            <div style={{ height: 24 }} />
          </div>
        </div>
      )}

      <StatusBar items={[
        current ? `FILE ${current.code}` : 'INDEX ROOT',
        'CLASSIFICATION ACTIVE',
        current ? `${categoryVolumes(current)} RECORDS` : `${CATEGORIES.length} SECTIONS`,
      ]} />
    </div>
  )
}
