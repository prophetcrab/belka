import { useEffect, useState } from 'react'
import type { StarRegion } from '../data/starRegions'

/** 数据卡片 */
function StatCell({ label, value, active, onClick }: { label: string; value: string; active?: boolean; onClick?: () => void }) {
  const [h, setH] = useState(false)
  const isActive = active || (h && onClick)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      onClick={onClick}
      style={{
        borderRadius: 8, padding: '8px 10px',
        cursor: onClick ? 'pointer' : 'default',
        background: isActive ? 'rgba(6,182,212,0.16)' : h ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.04)',
        border: isActive ? '1px solid rgba(6,182,212,0.5)' : h ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: isActive ? '0 0 16px -4px rgba(6,182,212,0.35), 0 0 28px -10px rgba(6,182,212,0.15)' : h ? '0 0 14px -4px rgba(6,182,212,0.25), 0 0 24px -8px rgba(6,182,212,0.1)' : 'none',
        transform: isActive ? 'translateY(-3px) scale(1.04)' : h ? 'translateY(-3px) scale(1.04)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 3 }}>
        {label}
      </div>
      <div style={{
        fontSize: 17, fontWeight: 500, letterSpacing: '0.04em',
        color: isActive ? '#e8f4ff' : h ? '#e8f4ff' : 'rgba(220,240,255,0.9)',
        textShadow: isActive ? '0 0 8px rgba(6,182,212,0.3)' : h ? '0 0 8px rgba(6,182,212,0.2)' : 'none',
        transition: 'all 0.3s ease',
      }}>
        {value}
      </div>
    </div>
  )
}

/** 骑士团行 */
function KnightRow({ name, note }: { name: string; note?: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 6, padding: '8px 10px', cursor: 'default',
        display: 'flex', alignItems: 'center', gap: 10,
        background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
        border: h ? '1px solid rgba(6,182,212,0.3)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: h ? '0 0 10px -3px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(3px)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: '#22d3ee',
        boxShadow: h ? '0 0 8px #22d3ee80' : 'none',
        flexShrink: 0, transition: 'all 0.3s ease',
      }} />
      <span style={{
        fontSize: 15, fontWeight: 500, letterSpacing: '0.04em',
        color: h ? '#e8f4ff' : 'rgba(220,240,255,0.9)',
        transition: 'all 0.3s ease',
      }}>
        {name}
      </span>
      {note && (
        <span style={{
          fontSize: 12, letterSpacing: '0.03em',
          color: 'rgba(6, 182, 212, 0.66)',
        }}>
          {note}
        </span>
      )}
    </div>
  )
}

/** 人口子卡片 */
function PopSubCell({ label, value }: { label: string; value: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 6, padding: '6px 8px', cursor: 'default',
        background: h ? 'rgba(103,232,249,0.14)' : 'rgba(103,232,249,0.05)',
        border: h ? '1px solid rgba(103,232,249,0.35)' : '1px solid rgba(103,232,249,0.12)',
        boxShadow: h ? '0 0 10px -3px rgba(103,232,249,0.2)' : 'none',
        transform: h ? 'translateY(-2px) scale(1.03)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{ fontSize: 12, color: 'rgba(103, 232, 249, 0.66)', letterSpacing: '0.04em', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 17, fontWeight: 500, color: 'rgba(200,245,255,0.9)', letterSpacing: '0.03em' }}>
        {value}
      </div>
    </div>
  )
}

/** 分区卡片 */
function SectionCard({ title, body, items }: { title: string; body: string; items?: string[] }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 10, padding: 14, marginBottom: 12,
        background: h
          ? 'rgba(6,18,28,0.45)'
          : 'rgba(4,14,22,0.3)',
        border: h ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.12)',
        boxShadow: h
          ? '0 0 16px -6px rgba(6,182,212,0.22), 0 0 30px -10px rgba(6,182,212,0.1)'
          : 'none',
        transform: h ? 'translateY(-2px) scale(1.01)' : 'none',
        transition: 'all 0.35s ease',
      }}
    >
      <h3 style={{
        fontSize: 16, fontWeight: 600, letterSpacing: '0.08em',
        color: h ? 'rgba(6,182,212,0.75)' : 'rgba(6,182,212,0.6)',
        marginBottom: 8, paddingLeft: 8,
        borderLeft: h ? '2px solid rgba(6,182,212,0.5)' : '2px solid rgba(6,182,212,0.25)',
        transition: 'all 0.35s ease',
      }}>
        {title}
      </h3>
      {items && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: body ? 8 : 0 }}>
          {items.map((item, i) => (
            <div key={i} style={{
              fontSize: 15, lineHeight: 1.7, letterSpacing: '0.03em',
              color: 'rgba(190, 215, 235, 0.88)',
              paddingLeft: 8,
            }}>
              {item}
            </div>
          ))}
        </div>
      )}
      {body ? (
        <div style={{
          fontSize: 15, lineHeight: 1.9, letterSpacing: '0.03em',
          color: 'rgba(190, 215, 235, 0.88)',
          whiteSpace: 'pre-line',
          paddingLeft: 8,
        }}>
          {body}
        </div>
      ) : null}
    </div>
  )
}

/** 星区信息浮层面板 */
function RegionInfoPanel({ region, onClose, closing: externalClosing, expandedStat, onToggleStat, sidebarOpen }: { region: StarRegion; onClose: () => void; closing?: boolean; expandedStat: string | null; onToggleStat: (label: string | null) => void; sidebarOpen?: boolean }) {
  const [hovered, setHovered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [contentKey, setContentKey] = useState(0)

  // region 切换时触发重新入场动画
  useEffect(() => {
    setContentKey(k => k + 1)
  }, [region.id])

  // 外部关闭信号
  useEffect(() => {
    if (externalClosing) setClosing(true)
  }, [externalClosing])

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 300)
  }

  return (
    <div
      className="pointer-events-auto"
      style={{
        width: 780, height: '78%', maxHeight: 720,
          perspective: '2000px', perspectiveOrigin: '50% 25%',
          animation: closing ? 'regionPanelOut 0.3s ease forwards' : 'regionPanelIn 0.3s ease both',
        }}
        key={contentKey}
      >
        <style>{`
          @keyframes regionPanelIn {
            from { opacity: 0; transform: translateY(50px) scale(0.94) rotateX(18deg)${sidebarOpen ? ' rotateY(12deg)' : ''}; }
            to   { opacity: 1; transform: translateY(0) scale(1) rotateX(12deg)${sidebarOpen ? ' rotateY(6deg)' : ''}; }
          }
          @keyframes regionPanelOut {
            from { opacity: 1; transform: translateY(0) scale(1) rotateX(12deg)${sidebarOpen ? ' rotateY(6deg)' : ''}; }
            to   { opacity: 0; transform: translateY(50px) scale(0.94) rotateX(18deg)${sidebarOpen ? ' rotateY(12deg)' : ''}; }
          }
        `}</style>
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            width: '100%', height: '100%',
            transform: hovered
              ? (sidebarOpen ? 'rotateX(6deg) rotateY(4deg) scale(1.02)' : 'rotateX(6deg) scale(1.02)')
              : (sidebarOpen ? 'rotateX(12deg) rotateY(6deg) scale(1)' : 'rotateX(12deg) scale(1)'),
            transition: 'transform 0.5s ease',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* 外发光 */}
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 22,
            background: hovered ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
            filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease',
          }} />

          {/* 玻璃面板 */}
          <div style={{
            width: '100%', height: '100%', borderRadius: 16, position: 'relative',
            border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
            background: `
              radial-gradient(ellipse at 30% 20%, rgba(6,30,48,0.25) 0%, transparent 60%),
              radial-gradient(ellipse at 70% 80%, rgba(4,20,36,0.18) 0%, transparent 50%),
              rgba(2,10,18,0.78)
            `,
            backdropFilter: 'blur(32px)',
            boxShadow: hovered
              ? '0 0 80px -20px rgba(6,182,212,0.3), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.18)'
              : '0 0 60px -20px rgba(6,182,212,0.18), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.1)',
            transition: 'all 0.5s ease',
            overflow: 'hidden',
          }}>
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

            {/* 内容区 */}
            <div className="relative z-10 h-full overflow-y-auto" style={{ padding: '48px 24px 24px' }}>
              {/* 标题 */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: region.edgeColor,
                    boxShadow: `0 0 10px ${region.edgeColor}80`,
                    flexShrink: 0,
                  }} />
                  <h2 style={{
                    fontSize: 30, fontWeight: 700, letterSpacing: '0.1em',
                    color: '#e8f4ff',
                    textShadow: '0 0 20px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.5)',
                  }}>
                    {region.name}
                  </h2>
                </div>
                {region.subtitle && (
                  <div style={{ fontSize: 15, letterSpacing: '0.06em', color: 'rgba(6, 182, 212, 0.76)', marginLeft: 20 }}>
                    {region.subtitle}
                  </div>
                )}
              </div>

              {/* 概述 */}
              {region.description && (
                <SectionCard title="概述" body={region.description} />
              )}

              {/* 数据网格 */}
              {region.stats && (
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8,
                  marginBottom: 18,
                }}>
                  {region.stats.map(s => (
                    <StatCell
                      key={s.label}
                      label={s.label}
                      value={s.value}
                      active={expandedStat === s.label}
                      onClick={(s as any).detail ? () => onToggleStat(expandedStat === s.label ? null : s.label) : undefined}
                    />
                  ))}
                </div>
              )}

              {/* 驻防骑士团详情展开 */}
              {expandedStat === '驻防骑士团' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(6,182,212,0.06)',
                  border: '1px solid rgba(6,182,212,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    驻防骑士团
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      '卡兰谷地的耀阳',
                      '荣光月桂',
                      '塔克什多尔的猎犬',
                      '不死勇士',
                      '寂静猎手',
                    ].map(name => (
                      <KnightRow key={name} name={name} />
                    ))}
                  </div>
                </div>
              )}

              {/* 内域世界详情展开 */}
              {expandedStat === '内域世界' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(6,182,212,0.06)',
                  border: '1px solid rgba(6,182,212,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    世界构成
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { label: '内域世界', value: '60,000 个' },
                      { label: '外域世界', value: '500,000 个' },
                      { label: '有人世界', value: '2 亿个' },
                    ].map(p => (
                      <PopSubCell key={p.label} label={p.label} value={p.value} />
                    ))}
                  </div>
                </div>
              )}

              {/* 人口详情展开 */}
              {expandedStat === '星区总人口' && (
                <div style={{
                  borderRadius: 10, padding: 14, marginBottom: 18, marginTop: -8,
                  background: 'rgba(103,232,249,0.06)',
                  border: '1px solid rgba(103,232,249,0.18)',
                  animation: 'regionPanelIn 0.25s ease both',
                }}>
                  <div style={{ fontSize: 13, color: 'rgba(103, 232, 249, 0.76)', letterSpacing: '0.06em', marginBottom: 10 }}>
                    星区人口构成
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { label: '内域世界', value: '~9×10¹⁵（9,000 万亿）' },
                      { label: '外域世界', value: '~1×10¹⁷（10 京）' },
                      { label: '有人世界', value: '~3×10¹⁷（30 京）' },
                    ].map(p => (
                      <PopSubCell key={p.label} label={p.label} value={p.value} />
                    ))}
                  </div>
                </div>
              )}

              {/* 分区 */}
              {region.sections?.map(s => (
                <SectionCard key={s.title} title={s.title} body={s.body} items={s.items} />
              ))}
            </div>
          </div>
        </div>
    </div>
  )
}

export default RegionInfoPanel
