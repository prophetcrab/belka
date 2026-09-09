import { useState } from 'react'

// ============================================================
// 共用卡片容器（hover 辉光 + 微浮动）
// ============================================================
export function Card({ children }: { children: React.ReactNode }) {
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

// ============================================================
// 卡片标题
// ============================================================
export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 style={{
      fontSize: 16, fontWeight: 600, letterSpacing: '0.1em',
      color: 'rgba(6, 182, 212, 0.88)',
      marginBottom: 8,
    }}>
      {children}
    </h3>
  )
}

// ============================================================
// 带 hover 浮起效果的单元格
// ============================================================
export function HoverCell({ children, compact }: { children: React.ReactNode; compact?: boolean }) {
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
