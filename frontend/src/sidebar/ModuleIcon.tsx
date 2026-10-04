import type { ModuleConfig } from '../types'

const C = '#22d3ee'

function IconSvg({ config }: { config: ModuleConfig }) {
  const cls = 'w-12 h-12'
  switch (config.geometry) {
    case 'icosahedron':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round">
          <circle cx="24" cy="24" r="10" opacity="0.85" />
          <ellipse cx="24" cy="24" rx="20" ry="5" opacity="0.35" transform="rotate(-15 24 24)" />
          <circle cx="24" cy="24" r="2.5" fill={C} stroke="none" opacity="0.5" />
        </svg>
      )
    case 'octahedron':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="24,5 41,24 24,43 7,24" opacity="0.65" />
          <polygon points="24,13 33,24 24,35 15,24" opacity="0.35" />
          <circle cx="24" cy="24" r="2" fill={C} stroke="none" opacity="0.5" />
        </svg>
      )
    case 'torusKnot':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.6" strokeLinecap="round">
          <circle cx="24" cy="24" r="14" opacity="0.55" />
          <path d="M24 10 A14 9 0 0 1 38 24 A14 9 0 0 1 24 38 A14 9 0 0 1 10 24 A14 9 0 0 1 24 10" opacity="0.35" />
          <circle cx="24" cy="24" r="2" fill={C} stroke="none" opacity="0.55" />
        </svg>
      )
    case 'gallery':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="11" width="32" height="24" rx="2" opacity="0.7" />
          <circle cx="17" cy="19" r="2.6" opacity="0.45" />
          <path d="M10 31 L19 23 L26 29 L32 24 L38 30" opacity="0.5" />
          <path d="M8 39 L40 39" opacity="0.25" />
        </svg>
      )
  }
}

export default function ModuleIcon({ config, onClick }: { config: ModuleConfig; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 106, height: 112, borderRadius: 10, cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
        background: 'rgba(6,182,212,0.06)',
        border: '1px solid rgba(6,182,212,0.12)',
        transition: 'all 0.3s ease',
        boxShadow: '0 2px 8px -2px rgba(0,0,0,0.3)',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'scale(1.08) translateY(-2px)'
        e.currentTarget.style.background = 'rgba(6,182,212,0.18)'
        e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'
        e.currentTarget.style.boxShadow = '0 0 24px -4px rgba(6,182,212,0.45), 0 4px 16px -4px rgba(0,0,0,0.4)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'scale(1) translateY(0)'
        e.currentTarget.style.background = 'rgba(6,182,212,0.06)'
        e.currentTarget.style.borderColor = 'rgba(6,182,212,0.12)'
        e.currentTarget.style.boxShadow = '0 2px 8px -2px rgba(0,0,0,0.3)'
      }}
    >
      <IconSvg config={config} />
      <span style={{
        fontSize: 13,
        fontWeight: 500,
        letterSpacing: '0.08em',
        color: 'rgba(210, 240, 255, 0.88)',
        textShadow: '0 0 8px rgba(6,182,212,0.3)',
      }}>
        {config.label}
      </span>
    </button>
  )
}

export function EmptySlot() {
  return (
    <div style={{
      width: 106, height: 112, borderRadius: 10,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
      border: '1px dashed rgba(6,182,212,0.05)',
    }}>
      <span style={{ fontSize: 18, color: 'rgba(6, 182, 212, 0.55)' }}>+</span>
      <span style={{ fontSize: 13, fontWeight: 500, letterSpacing: '0.08em', color: 'rgba(210, 240, 255, 0.55)' }}>
        扩展
      </span>
    </div>
  )
}
