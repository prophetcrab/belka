import './detailCards.css'

// ============================================================
// 共用卡片容器（hover 辉光 + 微浮动）
// ============================================================
export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="detail-cards-card"
    >
      {children}
    </div>
  )
}

// ============================================================
// 卡片标题
// ============================================================
export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="detail-cards-title">
      {children}
    </h3>
  )
}

// ============================================================
// 带 hover 浮起效果的单元格
// ============================================================
export function HoverCell({ children, compact }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <div
      className="detail-cards-cell" data-compact={compact}
    >
      {children}
    </div>
  )
}
