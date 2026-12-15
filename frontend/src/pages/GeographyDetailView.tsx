import './geographyDetailView.css'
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
        <div className="geography-detail-list" data-has-body={!!body}>
          {items.map((item, i) => (
            <div key={i} className="geography-detail-item">
              {item}
            </div>
          ))}
        </div>
      ) : null}
      {body && (
        <div className="geography-detail-body">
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
  const [closing, setClosing] = useState(false)

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none"
    >

      {/* 面板容器 */}
      <div
        className="absolute top-12 bottom-12 flex items-center pointer-events-auto geography-detail-frame"
        data-closing={closing}
      >
        <div className="geography-detail-stage">
          {/* 外发光 */}
          <div className="geography-detail-glow" />

          {/* 玻璃面板 */}
          <div
            className="geography-detail-glass"
          >
            {/* 内描边 */}
            <div className="geography-detail-rim" />
            <div className="geography-detail-border" />

            {/* 顶部反光 */}
            <div className="geography-detail-reflection" />

            {/* 关闭按钮 */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all geography-detail-close"
            >
              ✕
            </button>

            {/* ====== 内容区（模仿 CharacterDetailView 布局） ====== */}
            <div
              className="relative z-10 h-full overflow-y-auto geography-detail-scroll"
            >
              <div className="geography-detail-content">
                {/* ====== 标题区（模仿 BasicInfoCard 头部） ====== */}
                <Card>
                  <h2 className="geography-detail-title">
                    {data.name}
                  </h2>
                  <div className="geography-detail-tags">
                    <span className="geography-detail-subtitle">
                      {data.subtitle}
                    </span>
                  </div>

                  {/* 基本参数网格（模仿 BasicInfoCard 的 attrs 网格） */}
                  <div className="geography-detail-stats">
                    {data.stats.map((s) => (
                      <HoverCell key={s.label}>
                        <div className="geography-detail-key">
                          {s.label}
                        </div>
                        <div className="geography-detail-value">
                          {s.value}
                        </div>
                      </HoverCell>
                    ))}
                  </div>
                </Card>

                {/* ====== 概述卡片 ====== */}
                <Card>
                  <div className="geography-detail-body">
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
