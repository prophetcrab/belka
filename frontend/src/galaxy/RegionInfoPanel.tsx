import { garrison, worldCounts, population } from '../data/regionDetails'
import './regionInfoPanel.css'
import type { StarRegion } from '../types/map'

/** 数据卡片 */
function StatCell({ label, value, active, onClick }: { label: string; value: string; active?: boolean; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className="region-info-stat" data-active={active} data-clickable={!!onClick}
    >
      <div className="region-info-stat-label">
        {label}
      </div>
      <div className="region-info-stat-value">
        {value}
      </div>
    </div>
  )
}

/** 骑士团行 */
function KnightRow({ name, note }: { name: string; note?: string }) {
  return (
    <div
      className="region-info-knight"
    >
      <span className="region-info-bullet" />
      <span className="region-info-knight-name">
        {name}
      </span>
      {note && (
        <span className="region-info-note">
          {note}
        </span>
      )}
    </div>
  )
}

/** 人口子卡片 */
function PopSubCell({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="region-info-population"
    >
      <div className="region-info-population-label">
        {label}
      </div>
      <div className="region-info-population-value">
        {value}
      </div>
    </div>
  )
}

/** 分区卡片 */
function SectionCard({ title, body, items }: { title: string; body: string; items?: string[] }) {
  return (
    <div
      className="region-info-section"
    >
      <h3 className="region-info-section-title">
        {title}
      </h3>
      {items && (
        <div className="region-info-items" data-has-body={!!body}>
          {items.map((item, i) => (
            <div key={i} className="region-info-item">
              {item}
            </div>
          ))}
        </div>
      )}
      {body ? (
        <div className="region-info-body">
          {body}
        </div>
      ) : null}
    </div>
  )
}

/** 星区信息浮层面板 */
function RegionInfoPanel({ region, onClose, closing, expandedStat, onToggleStat, sidebarOpen }: { region: StarRegion; onClose: () => void; closing?: boolean; expandedStat: string | null; onToggleStat: (label: string | null) => void; sidebarOpen?: boolean }) {
  return (
    <div
      className="pointer-events-auto region-panel region-info-frame" data-sidebar={sidebarOpen}
      data-closing={closing}
      >
        <div
          className="region-info-stage"
        >
          {/* 外发光 */}
          <div className="region-info-glow" />

          {/* 玻璃面板 */}
          <div className="region-info-glass">
            {/* 内描边 */}
            <div className="region-info-rim" />
            <div className="region-info-border" />

            {/* 顶部反光 */}
            <div className="region-info-reflection" />

            {/* 关闭按钮 */}
            <button
              onClick={onClose}
              className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all region-info-close"
            >
              ✕
            </button>

            {/* 内容区 */}
            <div className="relative z-10 h-full overflow-y-auto region-info-content">
              {/* 标题 */}
              <div className="region-info-heading">
                <div className="region-info-title-row">
                  <span className="region-info-marker" style={{ background: region.edgeColor, boxShadow: `0 0 10px ${region.edgeColor}80` }} />
                  <h2 className="region-info-title">
                    {region.name}
                  </h2>
                </div>
                {region.subtitle && (
                  <div className="region-info-subtitle">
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
                <div className="region-info-stats" data-single={region.stats.length === 1}>
                  {region.stats.map(s => (
                    <StatCell
                      key={s.label}
                      label={s.label}
                      value={s.value}
                      active={expandedStat === s.label}
                      onClick={s.detail ? () => onToggleStat(expandedStat === s.label ? null : s.label) : undefined}
                    />
                  ))}
                </div>
              )}

              {/* 驻防骑士团详情展开 */}
              {expandedStat === '驻防骑士团' && (
                <div className="region-info-roster">
                  <div className="region-info-roster-title">
                    驻防骑士团
                  </div>
                  <div className="region-info-members">
                    {garrison.map(name => (
                      <KnightRow key={name} name={name} />
                    ))}
                  </div>
                </div>
              )}

              {/* 内域世界详情展开 */}
              {expandedStat === '内域世界' && (
                <div className="region-info-roster">
                  <div className="region-info-roster-title">
                    世界构成
                  </div>
                  <div className="region-info-population-grid">
                    {worldCounts.map(p => (
                      <PopSubCell key={p.label} label={p.label} value={p.value} />
                    ))}
                  </div>
                </div>
              )}

              {/* 人口详情展开 */}
              {expandedStat === '星区总人口' && (
                <div className="region-info-demographics">
                  <div className="region-info-demographics-title">
                    星区人口构成
                  </div>
                  <div className="region-info-population-grid">
                    {population.map(p => (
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
