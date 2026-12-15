import './speciesPanel.css'
import { useState, useEffect, useRef } from 'react'
import { listSpecies } from '../api/content'
import { useResource } from '../hooks/useResource'
import type { SpeciesEntry, SpeciesSectionItem, SpeciesStat } from '../types/content'

// ══════════════════════════════════════════════
// 属性资料格（可交互：悬停发光抬升）
// ══════════════════════════════════════════════
function StatGrid({ stats }: { stats: SpeciesStat[] }) {
  return (
    <div className="species-stats">
      {stats.map(s => (
        <div
          key={s.label}
          className="rounded-lg transition-all duration-300 species-stat"
          data-wide={s.wide}
        >
          <div className="species-stat-label">
            {s.label}
          </div>
          <div className="species-stat-value">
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
    <h3 className="species-heading">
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
    <div className="species-accordion">
      {items.map((it, i) => {
        const open = openSet.has(i)
        return (
          <div key={`${baseKey}-${i}`} className="rounded-lg transition-all species-entry" data-open={open}>
            <div
              onClick={() => toggle(i)}
              className="cursor-pointer transition-all flex items-center justify-between species-row"
            >
              <span className="species-label" data-open={open}>
                {it.label}
              </span>
              <span className="species-arrow" data-open={open}>
                ▸
              </span>
            </div>
            {open && (
              <div className="species-body">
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
      <div className="species-chips">
        {items.map((it, i) => {
          const active = i === activeIdx
          return (
            <div
              key={`${baseKey}-${i}`}
              onClick={() => setActiveIdx(i)}
              className="rounded-lg cursor-pointer transition-all species-chip"
              data-active={active}
            >
              {it.label}
            </div>
          )
        })}
      </div>
      {active && (
        <div key={`${baseKey}-${activeIdx}`} className="rounded-lg species-choice">
          <div className="species-choice-label">
            {active.label}
          </div>
          <div className="species-choice-body">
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
  const [closing, setClosing] = useState(false)
  const [shimmerKey, setShimmerKey] = useState(0)
  const { data } = useResource(listSpecies, category)
  const entries = data ?? []
  const [selected, setSelected] = useState<SpeciesEntry | null>(null)
  const [contentKey, setContentKey] = useState(0)
  const [leftKey, setLeftKey] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  // 分类切换时拉取物种列表并重置列表动画
  useEffect(() => {
    setSelected(null)
    setLeftKey(k => k + 1)
  }, [category])

  const selectEntry = (e: SpeciesEntry) => {
    setSelected(e)
    setContentKey(k => k + 1)
  }

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  const sel = selected ?? entries[0] ?? null

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* 右侧面板 —— 与 DetailPanel 同位同基座 */}
      <div
        className="absolute top-12 bottom-12 flex items-center pointer-events-auto species-frame"
        data-closing={closing}
      >
        <div className="species-stage">
          {/* 外发光 */}
          <div className="species-glow" />

          {/* 面板基座 */}
          <div
            onMouseEnter={() => setShimmerKey(k => k + 1)}
            className="species-glass"
          >
            {/* 内描边 */}
            <div className="species-rim" />
            <div className="species-border" />

            {/* 顶部反光 */}
            <div className="species-reflection" />

            {/* 关闭按钮 */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all species-close"
            >
              ✕
            </button>

            {/* 内容区：标题 + 上物种卡片条 + 下详情 */}
            <div className="relative z-10 h-full flex flex-col p-6 pt-12">
              <div className="species-heading-wrap">
                <h2 key={shimmerKey} className="species-category" data-shimmer={shimmerKey > 0}>
                  {category}
                </h2>
              </div>

              <div className="flex flex-col gap-3 flex-1 species-layout">
                {/* 上：物种卡片条（图标 + 名称），悬停时向镜头贴近并发光 */}
                <div
                  className="rounded-xl flex-shrink-0 transition-all duration-500 species-shelf"
                >
                  {/* 垂直内边距给卡片悬停放大留出空间，避免被裁切 */}
                  <div key={leftKey} ref={listRef} className="flex gap-3 overflow-x-auto w-full species-list">
                    {entries.length === 0 ? (
                      <div className="species-empty">
                        该分类下暂无物种记录
                      </div>
                    ) : entries.map(e => {
                      const active = sel?.id === e.id
                      return (
                        <div
                          key={e.id}
                          onClick={() => selectEntry(e)}
                          className="rounded-xl cursor-pointer transition-all flex-shrink-0 species-card"
                          data-active={active}
                        >
                          {/* 物种图标位（后续可换成实际图标图） */}
                          <div className="species-avatar" data-active={active}>
                            <svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke={active ? '#67e8f9' : 'rgba(34,211,238,0.65)'} strokeWidth="1.5">
                              <path d="M24 6 L39 15 V33 L24 42 L9 33 V15 Z" opacity="0.55" />
                              <circle cx="24" cy="24" r="9" opacity="0.35" />
                              <circle cx="24" cy="24" r="3.5" fill={active ? '#67e8f9' : 'rgba(34,211,238,0.65)'} stroke="none" opacity="0.8" />
                            </svg>
                          </div>
                          <span className="species-title" data-active={active}>
                            {e.title}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* 下：详情（悬停同样向镜头贴近并发光） */}
                <div
                  className="flex-1 rounded-xl transition-all duration-500 species-detail">
                  {sel ? (
                    <div key={contentKey} className="h-full overflow-y-auto species-scroll">
                      {/* 名称 + 概述 */}
                      <div className="species-name">
                        {sel.title}
                      </div>
                      {sel.content && (
                        <div className="species-description">
                          {sel.content}
                        </div>
                      )}

                      {/* 属性资料格 */}
                      {sel.data?.stats && sel.data.stats.length > 0 && (
                        <div className="species-stats-block">
                          <SectionHeader title="基础资料" />
                          <StatGrid stats={sel.data.stats} />
                        </div>
                      )}

                      {/* 结构化区段 */}
                      {sel.data?.sections?.map((sec, si) => (
                        <div key={si} className="species-section">
                          <SectionHeader title={sec.title} />
                          {sec.intro && (
                            <div className="species-intro">
                              {sec.intro}
                            </div>
                          )}
                          {sec.body && (
                            <div className="species-text">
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
                    <div className="h-full flex items-center justify-center species-prompt">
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
