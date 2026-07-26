import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { CharacterDetail } from '../data/characters'

// ============================================================
// 共用卡片容器
// ============================================================
function Card({ children }: { children: React.ReactNode }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 10,
        background: hovered
          ? 'rgba(6,18,28,0.45)'
          : 'rgba(4,14,22,0.35)',
        border: hovered
          ? '1px solid rgba(6,182,212,0.35)'
          : '1px solid rgba(6,182,212,0.14)',
        boxShadow: hovered
          ? '0 0 14px -4px rgba(6,182,212,0.25), 0 0 28px -8px rgba(6,182,212,0.1)'
          : 'none',
        transform: hovered ? 'translateY(-2px) scale(1.01)' : 'none',
        transition: 'all 0.35s ease',
        padding: 14,
      }}
    >
      {children}
    </div>
  )
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 style={{
      fontSize: 16, fontWeight: 600, letterSpacing: '0.1em',
      color: 'rgba(6,182,212,0.7)',
      marginBottom: 8,
    }}>
      {children}
    </h3>
  )
}

// ============================================================
// 立绘展示卡片
// ============================================================
function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(2,6,14,0.85)',
        backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '82vw', maxHeight: '88vh',
          borderRadius: 14, overflow: 'hidden',
          border: '1px solid rgba(6,182,212,0.35)',
          boxShadow: '0 0 60px -16px rgba(6,182,212,0.3), 0 20px 60px -20px rgba(0,0,0,0.6)',
          background: 'rgba(4,14,22,0.6)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <img
          src={src}
          alt="立绘"
          style={{ maxWidth: '82vw', maxHeight: '86vh', display: 'block', objectFit: 'contain' }}
        />
      </div>
    </div>,
    document.body
  )
}

function PortraitCard({ portraits }: { portraits: CharacterDetail['portraits'] }) {
  const [idx, setIdx] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 自动切换
  useEffect(() => {
    if (portraits.length <= 1) return
    timerRef.current = setInterval(() => {
      setIdx((prev) => (prev + 1) % portraits.length)
    }, 4000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [portraits.length])

  // 手动切换时重置定时器
  const goTo = (i: number) => {
    setIdx(i)
    if (timerRef.current) clearInterval(timerRef.current)
    if (portraits.length > 1) {
      timerRef.current = setInterval(() => {
        setIdx((prev) => (prev + 1) % portraits.length)
      }, 4000)
    }
  }

  const current = portraits[idx]

  return (
    <Card>
      {!current ? (
        <div style={{
          height: 320, borderRadius: 8,
          border: '1px dashed rgba(6,182,212,0.15)',
          background: 'rgba(6,182,212,0.03)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 14, color: 'rgba(6,182,212,0.2)', letterSpacing: '0.08em' }}>
            暂无立绘
          </span>
        </div>
      ) : (
      <>
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0.6; transform: translateX(30px); }
          to   { opacity: 1;   transform: translateX(0); }
        }
      `}</style>
      <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', height: 320, marginBottom: portraits.length > 1 ? 6 : 0 }}>
        <img
          key={idx}
          src={current.src}
          alt={current.label ?? '立绘'}
          onClick={() => setLightbox(true)}
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', opacity: 0.85, cursor: 'pointer', animation: 'slideInRight 0.35s ease' }}
        />
        {/* 底部蒙版 */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: '30%',
          background: 'linear-gradient(to top, rgba(4,14,22,0.5), transparent)',
          pointerEvents: 'none',
        }} />
        {/* 左右翻页按钮 */}
        {portraits.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); goTo((idx - 1 + portraits.length) % portraits.length) }}
              style={{
                position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%',
                background: 'rgba(2,10,18,0.55)', border: '1px solid rgba(6,182,212,0.2)',
                color: 'rgba(6,182,212,0.5)', fontSize: 14, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              ◂
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); goTo((idx + 1) % portraits.length) }}
              style={{
                position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%',
                background: 'rgba(2,10,18,0.55)', border: '1px solid rgba(6,182,212,0.2)',
                color: 'rgba(6,182,212,0.5)', fontSize: 14, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              ▸
            </button>
          </>
        )}
      </div>
      {portraits.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
          {portraits.map((p, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              title={p.label}
              style={{
                width: i === idx ? 8 : 6, height: i === idx ? 8 : 6,
                borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: i === idx ? 'rgba(6,182,212,0.85)' : 'rgba(6,182,212,0.2)',
                transition: 'all 0.25s',
              }}
            />
          ))}
        </div>
      )}
      {lightbox && <Lightbox src={current.src} onClose={() => setLightbox(false)} />}
      </>
      )}
    </Card>
  )
}

/** 带 hover 浮起效果的单元格 */
function HoverCell({ children, compact }: { children: React.ReactNode; compact?: boolean }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: compact ? 4 : 6,
        padding: compact ? '3px 8px' : '6px 8px',
        background: hovered
          ? 'rgba(6,182,212,0.12)'
          : compact ? 'rgba(6,182,212,0.06)' : 'rgba(6,182,212,0.05)',
        border: hovered
          ? '1px solid rgba(6,182,212,0.35)'
          : compact ? '1px solid rgba(6,182,212,0.1)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: hovered
          ? '0 0 12px -2px rgba(6,182,212,0.25), 0 0 24px -6px rgba(6,182,212,0.1)'
          : 'none',
        transform: hovered ? 'translateY(-2px) scale(1.04)' : 'none',
        transition: 'all 0.3s ease',
        cursor: 'default',
        letterSpacing: '0.04em',
      }}
    >
      {children}
    </div>
  )
}

// ============================================================
// 基本信息卡片（标题 + 属性网格 + 认证网格）
// ============================================================
function BasicInfoCard({ data }: { data: CharacterDetail }) {
  const { basic } = data
  return (
    <Card>
      {/* 名字 */}
      <h2 style={{
        fontSize: 22, fontWeight: 700, letterSpacing: '0.08em',
        color: '#e8f4ff', marginBottom: 4,
        textShadow: '0 0 16px rgba(6,182,212,0.25), 0 1px 2px rgba(0,0,0,0.5)',
      }}>
        {basic.name}
      </h2>
      {/* 头衔 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        {basic.titles.map((t) => (
          <span key={t} style={{
            fontSize: 12, letterSpacing: '0.06em',
            color: 'rgba(6,182,212,0.65)',
          }}>
            {t}
          </span>
        ))}
      </div>

      {/* 属性网格 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {basic.attrs.map((a) => (
          <HoverCell key={a.label}>
            <div style={{ fontSize: 14, color: 'rgba(6,182,212,0.5)', letterSpacing: '0.06em', marginBottom: 2 }}>
              {a.label}
            </div>
            <div style={{ fontSize: 16, color: 'rgba(220,240,255,0.9)', letterSpacing: '0.04em' }}>
              {a.value}
            </div>
          </HoverCell>
        ))}
      </div>

      {/* 认证 */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8,
      }}>
        {basic.certs.map((c) => (
          <HoverCell key={c.label} compact>
            <span style={{ color: 'rgba(6,182,212,0.55)', fontSize: 13 }}>{c.label} </span>
            <span style={{ fontWeight: 500, fontSize: 13, color: 'rgba(220,240,255,0.85)' }}>{c.value}</span>
          </HoverCell>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 通用正文卡片（简介、战斗风格等）
// ============================================================
function SectionCard({ title, body, items }: { title: string; body: string; items?: string[] }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {items ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {items.map((item, i) => (
            <div key={i} style={{
              fontSize: 15, lineHeight: 1.7, letterSpacing: '0.04em',
              color: 'rgba(200,225,240,0.82)',
              paddingLeft: 10, borderLeft: '2px solid rgba(6,182,212,0.25)',
            }}>
              {item}
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          fontSize: 15, lineHeight: 2, letterSpacing: '0.04em',
          color: 'rgba(200,225,240,0.82)',
          whiteSpace: 'pre-line',
        }}>
          {body}
        </div>
      )}
    </Card>
  )
}

// ============================================================
// 魔装卡片
// ============================================================
function EquipmentCard({ data }: { data: CharacterDetail }) {
  const eq = data.equipment[0]
  if (!eq) return null

  return (
    <Card>
      <CardTitle>{eq.title}</CardTitle>
      {eq.subtitle && (
        <div style={{
          fontSize: 16, letterSpacing: '0.06em', color: 'rgba(6,182,212,0.55)', marginBottom: 8,
        }}>
          {eq.subtitle}
        </div>
      )}
      {eq.intro && (
        <div style={{
          fontSize: 16, lineHeight: 1.9, letterSpacing: '0.04em',
          color: 'rgba(190,215,230,0.72)',
          whiteSpace: 'pre-line', marginBottom: 10,
        }}>
          {eq.intro}
        </div>
      )}
      {eq.items.map((item) => (
        <div key={item.name} style={{
          borderRadius: 6, padding: '8px 10px', marginBottom: 6,
          background: 'rgba(6,182,212,0.04)',
          border: '1px solid rgba(6,182,212,0.08)',
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 2 }}>
            <span style={{
              fontSize: 17, fontWeight: 500, letterSpacing: '0.04em',
              color: 'rgba(225,242,255,0.88)',
            }}>
              {item.name}
            </span>
            {item.code && (
              <span style={{
                fontSize: 14, letterSpacing: '0.08em',
                color: 'rgba(6,182,212,0.5)',
              }}>
                {item.code}
              </span>
            )}
          </div>
          <div style={{
            fontSize: 15, lineHeight: 1.7, letterSpacing: '0.03em',
            color: 'rgba(180,215,230,0.68)',
          }}>
            {item.desc}
          </div>
        </div>
      ))}
    </Card>
  )
}

// ============================================================
// 生平时间轴卡片
// ============================================================
function TimelineCard({ events }: { events: CharacterDetail['timeline'] }) {
  return (
    <Card>
      <CardTitle>角色生平</CardTitle>
      <div style={{
        borderLeft: '1px solid rgba(6,182,212,0.15)',
        paddingLeft: 14,
        maxHeight: 320, overflowY: 'auto',
      }}>
        {events.map((ev, i) => (
          <div key={i} style={{
            position: 'relative', paddingBottom: i < events.length - 1 ? 10 : 0,
          }}>
            {/* 时间轴圆点 */}
            <div style={{
              position: 'absolute', left: -19, top: 4,
              width: 7, height: 7, borderRadius: '50%',
              background: 'rgba(6,182,212,0.4)',
              border: '1px solid rgba(6,182,212,0.25)',
            }} />
            <div style={{
              fontSize: 12, letterSpacing: '0.06em',
              color: 'rgba(6,182,212,0.35)',
              marginBottom: 1,
            }}>
              王庭历{ev.year}年 · {ev.age}岁
            </div>
            <div style={{
              fontSize: 15, lineHeight: 1.7, letterSpacing: '0.03em',
              color: 'rgba(200,225,240,0.72)',
            }}>
              {ev.event}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 台词卡片
// ============================================================
function QuotesCard({ quotes }: { quotes: CharacterDetail['quotes'] }) {
  return (
    <Card>
      <CardTitle>台词</CardTitle>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {quotes.map((q, i) => (
          <div key={i} style={{
            borderLeft: '2px solid rgba(6,182,212,0.18)',
            paddingLeft: 10,
          }}>
            <div style={{
              fontSize: 15, lineHeight: 1.8, letterSpacing: '0.03em',
              color: 'rgba(215,235,248,0.72)',
              fontStyle: 'italic',
            }}>
              {q.text}
            </div>
            {q.context && (
              <div style={{
                fontSize: 12, letterSpacing: '0.04em',
                color: 'rgba(6,182,212,0.45)',
                marginTop: 3,
              }}>
                {q.context}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 主视图
// ============================================================
export default function CharacterDetailView({ data }: { data: CharacterDetail }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 10,
      paddingBottom: 20,
    }}>
      {/* 立绘 */}
      <PortraitCard portraits={data.portraits} />

      {/* 基本信息 */}
      <BasicInfoCard data={data} />

      {/* 通用分区（简介、战斗风格） */}
      {data.sections.map((s) => (
        <SectionCard key={s.id} title={s.title} body={s.body} items={s.items} />
      ))}

      {/* 魔装 */}
      <EquipmentCard data={data} />

      {/* 附录（血魔法等专题文章，放在魔装之后） */}
      {data.appendix?.map((s) => (
        <SectionCard key={s.id} title={s.title} body={s.body} items={s.items} />
      ))}

      {/* 生平时间轴 */}
      {data.timeline.length > 0 && <TimelineCard events={data.timeline} />}

      {/* 台词 */}
      <QuotesCard quotes={data.quotes} />
    </div>
  )
}
