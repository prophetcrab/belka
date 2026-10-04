import { useEffect, useRef, useState } from 'react'

// ══════════════════════════════════════════════════════════
// 王庭历（Imperial Calendar）时钟
//   历法：1 年 = 7 月 × 60 天 = 420 天；日内 24/60/60，与现实同速。
//   锚点：王庭历 18038 年 1 月 1 日 00:00:00 ⇔ 2026-10-04 00:00:00（现实当地）
//   换算：日期按真实「整天数」推进，时间部分直接取现实本地钟，故 1 王庭秒 = 1 现实秒。
//   风格：极简线条 + 3D 玻璃悬板 —— 发丝边框、边缘高光、随光标微倾的立体面板。
// ══════════════════════════════════════════════════════════

/** 锚点对应的现实日期（JS 月份 0-11，9 即十月） */
const EPOCH_REAL = { y: 2026, m: 9, d: 4 }
const EPOCH_IMPERIAL_YEAR = 18038
const DAYS_PER_MONTH = 60
const MONTHS_PER_YEAR = 7
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR
const MS_PER_DAY = 86_400_000

/** 面板基准倾角：右侧安置，右缘贴墙、左缘朝观者转出 */
const BASE_TILT = { x: 3, y: -14 }

interface ImperialDate {
  year: number
  month: number
  day: number
}

/** 由现实时刻换算王庭历日期 */
function toImperialDate(now: Date): ImperialDate {
  // 用 UTC 毫秒求「整天数」差，规避夏令时造成的非整数天
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const epoch = Date.UTC(EPOCH_REAL.y, EPOCH_REAL.m, EPOCH_REAL.d)
  const days = Math.round((today - epoch) / MS_PER_DAY)

  const yearOffset = Math.floor(days / DAYS_PER_YEAR)
  // 锚点之前的日期（负数）也要落到正确的月/日
  const rem = ((days % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR
  return {
    year: EPOCH_IMPERIAL_YEAR + yearOffset,
    month: Math.floor(rem / DAYS_PER_MONTH) + 1,
    day: (rem % DAYS_PER_MONTH) + 1,
  }
}

const pad = (n: number, len = 2) => String(n).padStart(len, '0')

const MONO = 'Consolas, "SF Mono", monospace'
const SERIF = '"Noto Serif SC", "SimSun", serif'
const CYAN = '103,232,249'
const LINE = '214,231,243'

/** 面板四角发丝刻线 */
const TICKS: {
  top?: number; left?: number; right?: number; bottom?: number
  bt?: boolean; bb?: boolean; bl?: boolean; br?: boolean
}[] = [
  { top: 6, left: 6, bt: true, bl: true },
  { top: 6, right: 6, bt: true, br: true },
  { bottom: 6, left: 6, bb: true, bl: true },
  { bottom: 6, right: 6, bb: true, br: true },
]

export default function ImperialClock({ hidden = false }: { hidden?: boolean }) {
  const [now, setNow] = useState(() => new Date())
  const panelRef = useRef<HTMLDivElement>(null)
  const cur = useRef({ ...BASE_TILT })
  const target = useRef({ ...BASE_TILT })

  // 对齐到整秒触发，避免 setInterval 的累积漂移
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    const tick = () => {
      setNow(new Date())
      id = setTimeout(tick, 1000 - (Date.now() % 1000))
    }
    tick()
    return () => clearTimeout(id)
  }, [])

  // 3D 视差：监听 window 而非面板本身，避免遮挡银河画布的拖拽/滚轮
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const onMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      target.current = { x: BASE_TILT.x - ny * 7, y: BASE_TILT.y + nx * 11 }
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // rAF 插值，平滑跟随
  useEffect(() => {
    let raf = 0
    const loop = () => {
      cur.current.x += (target.current.x - cur.current.x) * 0.07
      cur.current.y += (target.current.y - cur.current.y) * 0.07
      const el = panelRef.current
      if (el) {
        el.style.transform =
          `rotateX(${cur.current.x.toFixed(3)}deg) rotateY(${cur.current.y.toFixed(3)}deg)`
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const d = toImperialDate(now)
  const hms = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const sec = pad(now.getSeconds())

  return (
    <div
      style={{
        position: 'absolute', top: 30, right: 40, zIndex: 20,
        perspective: '820px', perspectiveOrigin: '100% 50%',
        // 装饰性 HUD，不拦截银河画布的拖拽/滚轮
        pointerEvents: 'none',
        opacity: hidden ? 0 : 1,
        transform: hidden ? 'translateY(-10px)' : 'none',
        transition: 'opacity 0.55s ease, transform 0.55s ease',
      }}
    >
      <style>{`
        @keyframes impBlink { 0%,100% { opacity: 1; } 50% { opacity: 0.2; } }
      `}</style>

      <div
        ref={panelRef}
        data-imp-clock
        style={{
          position: 'relative',
          padding: '18px 26px 20px',
          transformStyle: 'preserve-3d',
          transformOrigin: '100% 50%',
          // 静态基准姿态写在 JSX 里，保证不依赖 rAF（标签页隐藏时 rAF 会被节流）；
          // 鼠标移动时由 rAF 覆盖为插值后的视差角度。
          transform: `rotateX(${BASE_TILT.x}deg) rotateY(${BASE_TILT.y}deg)`,
          willChange: 'transform',
        }}
      >
        {/* 板体厚度：向后错开的暗层，形成实体板边缘 */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 4,
          background: 'linear-gradient(160deg, rgba(2,8,15,0.72), rgba(1,4,9,0.6))',
          border: `1px solid rgba(${LINE},0.1)`,
          transform: 'translateZ(-9px) translate(4px, 5px)',
        }} />

        {/* 玻璃板面 */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 4,
          background: `
            linear-gradient(150deg, rgba(12,34,50,0.5) 0%, rgba(4,14,24,0.46) 55%, rgba(3,10,18,0.5) 100%)
          `,
          backdropFilter: 'blur(9px) saturate(1.1)',
          WebkitBackdropFilter: 'blur(9px) saturate(1.1)',
          border: `1px solid rgba(${LINE},0.22)`,
          boxShadow: `
            inset 0 1px 0 rgba(${LINE},0.26),
            inset 0 -1px 0 rgba(0,0,0,0.35),
            0 22px 48px -26px rgba(0,0,0,0.92),
            0 0 46px -24px rgba(${CYAN},0.4)
          `,
        }} />

        {/* 左侧厚度面：暗示板体有厚度的棱边 */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0, left: 0, width: 2,
          background: `linear-gradient(180deg, rgba(${LINE},0.3), rgba(${LINE},0.06))`,
        }} />

        {/* 顶面高光 */}
        <div style={{
          position: 'absolute', top: 0, left: '14%', right: '14%', height: 1,
          background: `linear-gradient(90deg, transparent, rgba(${LINE},0.55), transparent)`,
        }} />

        {/* 四角刻线 */}
        {TICKS.map((c, i) => (
          <span key={i} style={{
            position: 'absolute', width: 11, height: 11,
            top: c.top, left: c.left, right: c.right, bottom: c.bottom,
            borderTop: c.bt ? `1px solid rgba(${CYAN},0.55)` : undefined,
            borderBottom: c.bb ? `1px solid rgba(${CYAN},0.55)` : undefined,
            borderLeft: c.bl ? `1px solid rgba(${CYAN},0.55)` : undefined,
            borderRight: c.br ? `1px solid rgba(${CYAN},0.55)` : undefined,
          }} />
        ))}

        {/* ===== 内容（略微前浮，强化层次） ===== */}
        <div style={{ position: 'relative', transform: 'translateZ(14px)' }}>
          {/* 标签行 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 11 }}>
            <span style={{
              fontFamily: MONO, fontSize: 10, letterSpacing: '0.34em', textTransform: 'uppercase',
              color: `rgba(${LINE},0.5)`,
            }}>IMPERIAL TIME</span>
            <span style={{
              fontFamily: SERIF, fontSize: 11, letterSpacing: '0.2em',
              color: `rgba(${LINE},0.72)`,
            }}>王庭历</span>
            <span style={{ flex: 1, minWidth: 18 }} />
            <span style={{
              width: 5, height: 5, borderRadius: '50%',
              background: `rgb(${CYAN})`,
              boxShadow: `0 0 7px rgba(${CYAN},0.7)`,
              animation: 'impBlink 2s steps(1,end) infinite',
            }} />
          </div>

          {/* 发丝分隔线 */}
          <div style={{
            height: 1, marginBottom: 12,
            background: `linear-gradient(90deg, rgba(${LINE},0.34), rgba(${LINE},0.14) 70%, transparent)`,
          }} />

          {/* 日期：主体，年·月·日同重 */}
          <div style={{
            display: 'flex', alignItems: 'baseline', gap: 11,
            fontFamily: MONO, fontVariantNumeric: 'tabular-nums',
            fontSize: 34, fontWeight: 300, lineHeight: 1.05, letterSpacing: '0.1em',
            color: `rgba(${LINE},0.96)`,
            textShadow: '0 1px 3px rgba(0,0,0,0.45)',
          }}>
            <span>{pad(d.year, 5)}</span>
            <span style={{ color: `rgba(${LINE},0.3)`, fontSize: 24 }}>·</span>
            <span>{pad(d.month)}</span>
            <span style={{ color: `rgba(${LINE},0.3)`, fontSize: 24 }}>·</span>
            <span>{pad(d.day)}</span>
          </div>

          {/* 时间：辅助级，仅秒位着青 */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 7 }}>
            <span style={{
              fontFamily: MONO, fontVariantNumeric: 'tabular-nums',
              fontSize: 15, fontWeight: 300, letterSpacing: '0.08em',
              color: `rgba(${LINE},0.5)`,
            }}>
              {hms}
              <span style={{ color: `rgba(${CYAN},0.8)` }}>:{sec}</span>
            </span>
            <span style={{ width: 1, height: 10, background: `rgba(${LINE},0.2)` }} />
            <span style={{
              fontFamily: SERIF, fontSize: 11.5, letterSpacing: '0.14em',
              color: `rgba(${LINE},0.42)`,
            }}>{d.month} 月 {d.day} 日</span>
          </div>

          {/* 月份刻度：7 段发丝线，当前月着青 */}
          <div style={{ display: 'flex', gap: 4, marginTop: 13 }}>
            {Array.from({ length: MONTHS_PER_YEAR }, (_, i) => (
              <span key={i} style={{
                width: 16, height: 2,
                background: i === d.month - 1
                  ? `rgba(${CYAN},0.9)`
                  : `rgba(${LINE},0.16)`,
              }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
