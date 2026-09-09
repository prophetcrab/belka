import { useState, useEffect } from 'react'
import { getKnight } from '../data/knights'
import { getFaction } from '../data/factions'
import type { GeographyData } from '../data/geography'
import { type StarRangerMember } from '../data/starRanger'
import { getTeamMembers, getHeadquarterMembers } from '../data/hunterTeams'
import type { CharacterDetail } from '../data/characters'
import CharacterDetailView from './CharacterDetailView'
import GeographyDetailView from './GeographyDetailView'

/** 成员头像卡片（带 hover 动效） */
function MemberCard({ member, onClick }: { member: StarRangerMember; onClick: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      style={{
        aspectRatio: '1', borderRadius: 10, cursor: 'pointer',
        background: 'transparent',
        border: hovered
          ? '1px solid rgba(6,182,212,0.55)'
          : '1px solid rgba(6,182,212,0.18)',
        boxShadow: hovered
          ? '0 0 20px -4px rgba(6,182,212,0.35), 0 0 40px -8px rgba(6,182,212,0.15)'
          : 'none',
        transform: hovered ? 'translateY(-4px) scale(1.06)' : 'none',
        transition: 'all 0.35s ease',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', position: 'relative',
      }}
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {member.avatar ? (
          <img src={member.avatar} alt={member.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.72 }} />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, rgba(6,182,212,0.03) 50%, rgba(6,182,212,0.08) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{
              fontSize: 40, color: 'rgba(6, 182, 212, 0.55)', fontWeight: 300,
            }}>{member.name[0]}</span>
          </div>
        )}
        {/* 边缘渐变蒙版 */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '35%',
          background: 'linear-gradient(to bottom, rgba(4,14,22,0.55), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '38%',
          background: 'linear-gradient(to top, rgba(4,14,22,0.6), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '14%',
          background: 'linear-gradient(to right, rgba(4,14,22,0.4), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '14%',
          background: 'linear-gradient(to left, rgba(4,14,22,0.4), transparent)', pointerEvents: 'none' }} />
        {/* 底部信息条 */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '10px 8px 8px',
          background: 'linear-gradient(to top, rgba(2,10,16,0.72) 0%, rgba(2,10,16,0.35) 60%, transparent 100%)',
          display: 'flex', justifyContent: 'flex-end',
        }}>
          <span style={{
            fontSize: 13, fontWeight: 500, letterSpacing: '0.04em',
            color: hovered ? 'rgba(220,242,255,0.95)' : 'rgba(200,230,255,0.85)',
            textShadow: hovered
              ? '0 0 14px rgba(6,182,212,0.5), 0 0 6px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.8)'
              : '0 0 10px rgba(6,182,212,0.3), 0 1px 2px rgba(0,0,0,0.8)',
            transition: 'all 0.35s ease',
          }}>
            {member.name}
          </span>
        </div>
      </div>
    </div>
  )
}

/** 空占位卡片 */
function EmptySlot() {
  return (
    <div style={{
      aspectRatio: '1', borderRadius: 10,
      background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.12)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(6,182,212,0.1)',
        border: '1px solid rgba(6,182,212,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20, color: 'rgba(6, 182, 212, 0.66)' }}>?</div>
    </div>
  )
}

const HUNTER_TEAMS = ['帝国意志', '天穹之鹰', '永恒之盾', '天威猎刃', '耀阳之剑', '星辰游侠', '深渊回声', '微光侍者']

/** 右侧面板内容分发：每个左侧选项对应各自的展示内容 */
function rightPanelContent(selectedSub: string, knightId: string, onSelectMember: (m: StarRangerMember) => void) {
  // 游猎骑士队子项 —— 仅显示已填充的成员
  if (HUNTER_TEAMS.includes(selectedSub)) {
    const members = getTeamMembers(selectedSub).filter(Boolean) as StarRangerMember[]
    if (members.length === 0) return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {members.map((m) => (
          <MemberCard key={m.id} member={m} onClick={() => onSelectMember(m)} />
        ))}
      </div>
    )
  }

  // 骑士团本部 —— 4 格（不死勇士除外）
  if (selectedSub === '骑士团本部') {
    if (knightId === 'k_busi') return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    const members = getHeadquarterMembers(knightId, selectedSub)
    const slots = 4
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => {
          const m = members[i]
          return m
            ? <MemberCard key={m.id} member={m} onClick={() => onSelectMember(m)} />
            : <EmptySlot key={`empty-${i}`} />
        })}
      </div>
    )
  }

  // 领主骑士 —— 18 格占位（不死勇士除外）
  if (selectedSub === '领主骑士') {
    if (knightId === 'k_busi') return (
      <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
        暂无数据
      </div>
    )
    const slots = 18
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => (
          <EmptySlot key={`empty-${i}`} />
        ))}
      </div>
    )
  }

  // 守护骑士 —— 8 格占位
  if (selectedSub === '守护骑士') {
    const slots = 8
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: slots }, (_, i) => (
          <EmptySlot key={`empty-${i}`} />
        ))}
      </div>
    )
  }

  // ---- 未配置的选项：置空 ----
  return (
    <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
      暂无数据
    </div>
  )
}

function CharacterDetailPanel({ memberId }: { memberId: string }) {
  const [charDetail, setCharDetail] = useState<CharacterDetail | null>(null)
  useEffect(() => {
    setCharDetail(null)
    fetch(`/api/characters/${memberId}`).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) setCharDetail(j.data)
    }).catch(e => console.error('Character API:', e))
  }, [memberId])
  if (!charDetail) return (
    <div style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>加载中...</div>
  )
  return <CharacterDetailView data={charDetail} />
}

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

  // 各骑士团左侧菜单配置
  const knightMenuConfig: Record<string, { topItems: string[]; subMenus: Record<string, string[]> }> = {
    k_yang: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '游猎骑士队'],
      subMenus: {
        '游猎骑士队': ['帝国意志', '天穹之鹰', '永恒之盾', '天威猎刃', '耀阳之剑', '星辰游侠'],
      },
    },
    k_rong: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '守护骑士'],
      subMenus: {},
    },
    k_busi: {
      topItems: ['骑士团概述', '骑士团本部', '领主骑士', '游猎骑士队'],
      subMenus: {
        '游猎骑士队': ['深渊回声', '微光侍者'],
      },
    },
  }

  // 势力菜单配置
  const factionMenuConfig: Record<string, { topItems: string[]; subMenus: Record<string, string[]> }> = {
    f_belka: {
      topItems: ['势力概述'],
      subMenus: {},
    },
    f_ragul: {
      topItems: ['势力概述'],
      subMenus: {},
    },
    f_cloud: {
      topItems: ['势力概述'],
      subMenus: {},
    },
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
