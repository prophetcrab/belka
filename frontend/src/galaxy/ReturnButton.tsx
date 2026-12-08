import { useState } from 'react'

/** 返回按钮（玻璃面板风格） */
function ReturnButton({ onClick }: { onClick?: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="absolute top-5 left-5 z-20 cursor-pointer"
      style={{
        background: 'none', border: 'none', padding: 0,
        fontFamily: 'monospace',
      }}
    >
      {/* 外发光 */}
      <div style={{
        position: 'absolute', inset: -3, borderRadius: 14,
        background: hovered ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.04)',
        filter: 'blur(8px)', pointerEvents: 'none',
        transition: 'all 0.4s ease',
      }} />

      <div style={{
        position: 'relative',
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 20px 10px 14px',
        borderRadius: 11,
        background: hovered
          ? 'rgba(0,22,34,0.45)'
          : 'rgba(0,16,26,0.32)',
        backdropFilter: 'blur(10px)',
        border: hovered
          ? '1px solid rgba(6,182,212,0.45)'
          : '1px solid rgba(6,182,212,0.22)',
        boxShadow: hovered
          ? '0 0 30px -8px rgba(6,182,212,0.3), 0 0 50px -12px rgba(6,182,212,0.15), 0 8px 20px -6px rgba(0,0,0,0.5)'
          : '0 4px 12px -4px rgba(0,0,0,0.4)',
        transform: hovered ? 'translateY(-2px) scale(1.02)' : 'none',
        transition: 'all 0.4s ease',
        overflow: 'hidden',
      }}>
        {/* 内描边 */}
        <div style={{
          position: 'absolute', inset: 3, borderRadius: 9, pointerEvents: 'none',
          border: '1px solid rgba(6,182,212,0.35)',
          opacity: hovered ? 0.7 : 0.35,
          transition: 'opacity 0.4s ease',
        }} />

        {/* 顶部反光 */}
        <div style={{
          position: 'absolute', top: 0, left: '15%', right: '15%', height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.3), transparent)',
          pointerEvents: 'none',
        }} />

        {/* 箭头图标 */}
        <span style={{
          fontSize: 16, lineHeight: 1,
          color: hovered ? '#a5f3fc' : 'rgba(34,211,238,0.6)',
          textShadow: hovered
            ? '0 0 10px rgba(6,182,212,0.4)'
            : 'none',
          transform: hovered ? 'translateX(-2px)' : 'none',
          transition: 'all 0.4s ease',
        }}>
          ◂
        </span>

        {/* 文字 */}
        <span style={{
          fontSize: 14, letterSpacing: '0.1em', fontWeight: 500,
          color: hovered ? '#e8f4ff' : 'rgba(180,215,235,0.7)',
          textShadow: hovered
            ? '0 0 12px rgba(6,182,212,0.3)'
            : 'none',
          transition: 'all 0.4s ease',
        }}>
          返回
        </span>
      </div>
    </button>
  )
}

export default ReturnButton
