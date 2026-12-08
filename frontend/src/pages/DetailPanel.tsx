import { useState, useEffect } from 'react'
import { getKnight } from '../data/knights'
import { getFaction } from '../data/factions'
import type { GeographyData } from '../data/geography'
import { type StarRangerMember } from '../data/starRanger'
import GeographyDetailView from './GeographyDetailView'
import CharacterDetailPanel from './detail/CharacterDetailPanel'
import { factionMenuConfig, knightMenuConfig } from './detail/menuConfig'
import { rightPanelContent } from './detail/RightPanelContent'

export default function DetailPanel({
  knightId,
  onClose,
}: {
  knightId: string
  panelLabel?: string
  onClose: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const [leftCardHovered, setLeftCardHovered] = useState(false)
  const [rightCardHovered, setRightCardHovered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [shimmerKey, setShimmerKey] = useState(0)
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null)
  const [selectedSub, setSelectedSub] = useState<string | null>(null)
  const [selectedMember, setSelectedMember] = useState<StarRangerMember | null>(null)
  const [contentKey, setContentKey] = useState(0)
  const [leftKey, setLeftKey] = useState(0)

  const knight = getKnight(knightId)
  const faction = !knight ? getFaction(knightId) : undefined
  const isFaction = !!faction
  const [geography, setGeog] = useState<GeographyData | undefined>(undefined)
  const isGeography = knightId.startsWith('g_') && !knight && !faction
  useEffect(() => {
    if (!isGeography) { setGeog(undefined); return }
    fetch(`/api/geography/${knightId}`).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setGeog(j.data)
    }).catch(() => setGeog(undefined))
  }, [knightId, isGeography])

  // 切换实体时重置状态并触发左右两侧动画；若菜单仅一项则自动选中
  useEffect(() => {
    setExpandedMenu(null)
    setSelectedMember(null)
    setContentKey(k => k + 1)
    setLeftKey(k => k + 1)

    const config = knightMenuConfig[knightId] ?? factionMenuConfig[knightId]
    const items = config?.topItems ?? []
    setSelectedSub(items.length === 1 ? items[0] : null)
  }, [knightId])

  // 点击左侧条目时仅触发右侧内容动画
  useEffect(() => {
    setContentKey(k => k + 1)
  }, [selectedSub])

  // 选中/返回成员时仅触发右侧内容动画
  useEffect(() => {
    setContentKey(k => k + 1)
  }, [selectedMember])

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  const menuConfig = knightMenuConfig[knightId] ?? factionMenuConfig[knightId]
  const topItems = menuConfig?.topItems ?? []
  const subMenus = menuConfig?.subMenus ?? {}

  // 地理自然 → 全宽卡片式布局，无需左侧菜单
  if (isGeography && geography) {
    return <GeographyDetailView data={geography} onClose={handleClose} />
  }

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* 右侧面板 */}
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

          {/* 面板 */}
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

            {/* 内容区 */}
            {(knight || faction) ? (
              <div className="relative z-10 h-full flex flex-col p-6 pt-12">
                <div key={leftKey} style={{ animation: 'contentIn 0.45s ease both' }}>
                <h2 key={shimmerKey} style={{
                  fontSize: 32, fontWeight: 700, letterSpacing: '0.12em',
                  marginBottom: 8, paddingLeft: 28, paddingTop: 14,
                  color: '#e8f4ff',
                  textShadow: '0 1px 0 rgba(6,182,212,0.4), 0 2px 0 rgba(6,182,212,0.25), 0 3px 6px rgba(0,0,0,0.4), 0 0 20px rgba(6,182,212,0.35), 0 0 40px rgba(6,182,212,0.15), 0 0 80px rgba(6,182,212,0.08)',
                  animation: shimmerKey > 0 ? 'textShimmer 0.6s ease forwards' : 'none',
                }}>
                  {knight?.name ?? faction?.name}
                </h2>
                </div>

                <div className="flex gap-4 flex-1" style={{ minHeight: 0 }}>
                  <div
                    onMouseEnter={() => setLeftCardHovered(true)}
                    onMouseLeave={() => setLeftCardHovered(false)}
                    className="rounded-xl flex-shrink-0 transition-all duration-500 flex flex-col"
                    style={{
                      width: 240, padding: 14,
                      marginLeft: -20,
                      background: leftCardHovered
                        ? 'radial-gradient(ellipse at 40% 30%, rgba(6,182,212,0.1), rgba(6,34,52,0.12), transparent 70%), rgba(3,16,26,0.58)'
                        : 'radial-gradient(ellipse at 40% 30%, rgba(4,24,40,0.12), transparent), rgba(2,12,20,0.45)',
                      border: leftCardHovered ? '1px solid rgba(6,182,212,0.6)' : '1px solid rgba(6,182,212,0.22)',
                      backdropFilter: 'blur(28px)',
                      boxShadow: leftCardHovered
                        ? '0 0 40px -8px rgba(6,182,212,0.35), 0 0 80px -16px rgba(6,182,212,0.2), 0 14px 36px -10px rgba(0,0,0,0.6)'
                        : '0 8px 24px -8px rgba(0,0,0,0.45), 0 0 16px -5px rgba(6,182,212,0.1), inset 0 1px 0 rgba(6,182,212,0.08)',
                      transform: leftCardHovered ? 'translateY(-6px) scale(1.03)' : 'translateY(-4px) scale(1)',
                      gap: 6,
                    }}
                  >
                    <div key={leftKey} style={{ display: 'flex', flexDirection: 'column', gap: 6, animation: 'contentIn 0.45s ease both' }}>
                    {menuConfig && topItems.map(label => {
                      const isExpanded = expandedMenu === label
                      const hasSub = label in subMenus
                      return (
                        <div key={label}>
                          <div className="rounded-lg cursor-pointer transition-all"
                            onClick={() => { if (hasSub) { setExpandedMenu(isExpanded ? null : label) } else { setSelectedSub(label); setSelectedMember(null) } }}
                            style={{
                              padding: '10px 14px',
                              fontSize: 14, letterSpacing: '0.05em',
                              color: isExpanded ? '#ffffff' : 'rgba(180,210,230,0.55)',
                              background: isExpanded ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.03)',
                              border: isExpanded ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.06)',
                              boxShadow: isExpanded ? '0 0 16px -4px rgba(6,182,212,0.2)' : 'none',
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}
                            onMouseEnter={e => {
                              if (!isExpanded) {
                                e.currentTarget.style.color = '#ffffff'
                                e.currentTarget.style.background = 'rgba(6,182,212,0.18)'
                                e.currentTarget.style.borderColor = 'rgba(6,182,212,0.45)'
                                e.currentTarget.style.boxShadow = '0 0 16px -4px rgba(6,182,212,0.3), inset 0 0 12px -4px rgba(6,182,212,0.1)'
                                e.currentTarget.style.transform = 'translateX(3px)'
                              }
                            }}
                            onMouseLeave={e => {
                              if (!isExpanded) {
                                e.currentTarget.style.color = 'rgba(180,210,230,0.55)'
                                e.currentTarget.style.background = 'rgba(6,182,212,0.03)'
                                e.currentTarget.style.borderColor = 'rgba(6,182,212,0.06)'
                                e.currentTarget.style.boxShadow = 'none'
                                e.currentTarget.style.transform = 'translateX(0)'
                              }
                            }}
                          >
                            {label}
                            {hasSub && (
                              <span style={{ fontSize: 10, color: isExpanded ? 'rgba(6,182,212,0.7)' : 'rgba(6,182,212,0.3)', transition: 'transform 0.3s', transform: isExpanded ? 'rotate(90deg)' : 'none' }}>
                                ▸
                              </span>
                            )}
                          </div>
                          {hasSub && isExpanded && (
                            <div className="flex flex-col" style={{ paddingLeft: 12, marginTop: 2, gap: 2 }}>
                              {subMenus[label].map(sub => (
                                <div key={sub}
                                  onClick={() => { setSelectedSub(sub); setSelectedMember(null) }}
                                  className="rounded-md cursor-pointer transition-all"
                                  style={{
                                    padding: '8px 12px',
                                    fontSize: 13, letterSpacing: '0.04em',
                                    color: selectedSub === sub ? '#ffffff' : 'rgba(160,200,220,0.5)',
                                    background: selectedSub === sub ? 'rgba(6,182,212,0.15)' : 'rgba(6,182,212,0.02)',
                                    border: selectedSub === sub ? '1px solid rgba(6,182,212,0.35)' : '1px solid rgba(6,182,212,0.04)',
                                    boxShadow: selectedSub === sub ? '0 0 12px -3px rgba(6,182,212,0.25)' : 'none',
                                  }}
                                  onMouseEnter={e => {
                                    if (selectedSub !== sub) {
                                      e.currentTarget.style.color = '#ffffff'
                                      e.currentTarget.style.background = 'rgba(6,182,212,0.14)'
                                      e.currentTarget.style.borderColor = 'rgba(6,182,212,0.3)'
                                      e.currentTarget.style.boxShadow = '0 0 12px -3px rgba(6,182,212,0.2)'
                                      e.currentTarget.style.transform = 'translateX(2px)'
                                    }
                                  }}
                                  onMouseLeave={e => {
                                    if (selectedSub !== sub) {
                                      e.currentTarget.style.color = 'rgba(160,200,220,0.5)'
                                      e.currentTarget.style.background = 'rgba(6,182,212,0.02)'
                                      e.currentTarget.style.borderColor = 'rgba(6,182,212,0.04)'
                                      e.currentTarget.style.boxShadow = 'none'
                                      e.currentTarget.style.transform = 'translateX(0)'
                                    }
                                  }}
                                >
                                  {sub}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                    </div>
                  </div>
                  <div
                    onMouseEnter={() => setRightCardHovered(true)}
                    onMouseLeave={() => setRightCardHovered(false)}
                    className="flex-1 rounded-xl transition-all duration-500"
                    style={{
                      padding: 18,
                      marginRight: 16,
                      background: rightCardHovered
                        ? 'radial-gradient(ellipse at 60% 50%, rgba(4,24,40,0.15), transparent 70%), rgba(2,8,14,0.55)'
                        : 'radial-gradient(ellipse at 60% 50%, rgba(4,24,40,0.1), transparent), rgba(2,12,20,0.4)',
                      border: rightCardHovered ? '1px solid rgba(6,182,212,0.6)' : '1px solid rgba(6,182,212,0.15)',
                      backdropFilter: 'blur(20px)',
                      boxShadow: rightCardHovered
                        ? '0 0 40px -8px rgba(6,182,212,0.35), 0 0 80px -16px rgba(6,182,212,0.2), 0 10px 28px -8px rgba(0,0,0,0.5)'
                        : '0 6px 20px -6px rgba(0,0,0,0.4), 0 0 14px -4px rgba(6,182,212,0.08)',
                      transform: rightCardHovered ? 'translateY(-4px) scale(1.02)' : 'translateY(-2px) scale(1)',
                      overflow: 'auto',
                    }}
                  >
                    <div key={contentKey} style={{ animation: 'contentIn 0.45s ease both' }}>
                    {selectedMember ? (
                      <div style={{ padding: '8px 0' }}>
                        <button
                          onClick={() => setSelectedMember(null)}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'rgba(6, 182, 212, 0.66)', fontSize: 15,
                            letterSpacing: '0.06em',
                            padding: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: 4,
                          }}
                        >
                          ◂ 返回
                        </button>
                        <CharacterDetailPanel memberId={selectedMember.id} />
                      </div>
                    ) : selectedSub ? (
                      isFaction && selectedSub === '势力概述' ? (
                        <div style={{ padding: '8px 0' }}>
                          <h3 style={{ fontSize: 24, fontWeight: 600, letterSpacing: '0.06em', color: '#e8f4ff', marginBottom: 16, textShadow: '0 0 16px rgba(6,182,212,0.25)' }}>
                            {faction?.name}
                          </h3>
                          <div style={{ fontSize: 16, lineHeight: 2.2, letterSpacing: '0.04em', color: 'rgba(195, 218, 240, 0.88)', whiteSpace: 'pre-line' }}>
                            {faction?.description}
                          </div>
                        </div>
                      ) : rightPanelContent(selectedSub, knightId, setSelectedMember)
                    ) : (
                      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 14, textAlign: 'center', marginTop: 60 }}>
                        选择左侧项目查看详情
                      </div>
                    )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10 h-full flex items-center justify-center" style={{ color: 'rgba(255, 255, 255, 0.55)', fontSize: 14 }}>
                暂无数据
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
