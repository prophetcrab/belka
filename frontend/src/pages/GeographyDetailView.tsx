import { useState } from 'react'
import type { GeographyData } from '../data/geography'
import { Card, CardTitle, HoverCell } from '../components/DetailCards'

// ============================================================
// 正文卡片（复用 CharacterDetailView 的 SectionCard 模式）
// ============================================================
function SectionCard({ title, body, items }: { title: string; body: string; items?: string[] }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {items ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: body ? 10 : 0 }}>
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
      ) : null}
      {body && (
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
// 主视图
// ============================================================
export default function GeographyDetailView({ data, onClose }: {
  data: GeographyData
  onClose: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const [closing, setClosing] = useState(false)

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none"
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
        @keyframes contentIn {
          from { opacity: 0; transform: translateY(30px); filter: blur(4px); }
          to   { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
      `}</style>

      {/* 面板容器 */}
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

          {/* 玻璃面板 */}
          <div
            onMouseEnter={() => setHovered(true)}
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
              overflow: 'hidden',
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

            {/* ====== 内容区（模仿 CharacterDetailView 布局） ====== */}
            <div
              className="relative z-10 h-full overflow-y-auto"
              style={{ padding: '48px 24px 24px' }}
            >
              <div style={{
                display: 'flex', flexDirection: 'column', gap: 10,
                paddingBottom: 20,
                animation: 'contentIn 0.5s ease both',
              }}>
                {/* ====== 标题区（模仿 BasicInfoCard 头部） ====== */}
                <Card>
                  <h2 style={{
                    fontSize: 22, fontWeight: 700, letterSpacing: '0.08em',
                    color: '#e8f4ff', marginBottom: 4,
                    textShadow: '0 0 16px rgba(6,182,212,0.25), 0 1px 2px rgba(0,0,0,0.5)',
                  }}>
                    {data.name}
                  </h2>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: 12, letterSpacing: '0.06em',
                      color: 'rgba(6, 182, 212, 0.88)',
                    }}>
                      {data.subtitle}
                    </span>
                  </div>

                  {/* 基本参数网格（模仿 BasicInfoCard 的 attrs 网格） */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                    {data.stats.map((s) => (
                      <HoverCell key={s.label}>
                        <div style={{ fontSize: 14, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 2 }}>
                          {s.label}
                        </div>
                        <div style={{ fontSize: 16, color: 'rgba(220,240,255,0.9)', letterSpacing: '0.04em' }}>
                          {s.value}
                        </div>
                      </HoverCell>
                    ))}
                  </div>
                </Card>

                {/* ====== 概述卡片 ====== */}
                <Card>
                  <div style={{
                    fontSize: 15, lineHeight: 2, letterSpacing: '0.04em',
                    color: 'rgba(200,225,240,0.82)',
                    whiteSpace: 'pre-line',
                  }}>
                    {data.description}
                  </div>
                </Card>

                {/* ====== 分区卡片（模仿 SectionCard 模式） ====== */}
                {data.sections.map((s) => (
                  <SectionCard key={s.title} title={s.title} body={s.body} items={s.items} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
