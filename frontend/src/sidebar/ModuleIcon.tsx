import type { ModuleConfig } from '../types'

const C = 'currentColor'

function IconSvg({ config }: { config: ModuleConfig }) {
  const cls = 'w-12 h-12'
  switch (config.geometry) {
    case 'icosahedron':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round">
          <circle cx="24" cy="24" r="10" opacity="0.85" />
          <ellipse cx="24" cy="24" rx="20" ry="5" opacity="0.60" transform="rotate(-15 24 24)" />
          <circle cx="24" cy="24" r="2.5" fill={C} stroke="none" opacity="0.72" />
        </svg>
      )
    case 'octahedron':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="24,5 41,24 24,43 7,24" opacity="0.94" />
          <polygon points="24,13 33,24 24,35 15,24" opacity="0.60" />
          <circle cx="24" cy="24" r="2" fill={C} stroke="none" opacity="0.72" />
        </svg>
      )
    case 'torusKnot':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.6" strokeLinecap="round">
          <circle cx="24" cy="24" r="14" opacity="0.87" />
          <path d="M24 10 A14 9 0 0 1 38 24 A14 9 0 0 1 24 38 A14 9 0 0 1 10 24 A14 9 0 0 1 24 10" opacity="0.60" />
          <circle cx="24" cy="24" r="2" fill={C} stroke="none" opacity="0.87" />
        </svg>
      )
    case 'gallery':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="11" width="32" height="24" rx="2" opacity="0.9" />
          <circle cx="17" cy="19" r="2.6" opacity="0.65" />
          <path d="M10 31 L19 23 L26 29 L32 24 L38 30" opacity="0.72" />
          <path d="M8 39 L40 39" opacity="0.25" />
        </svg>
      )
  }
}

export default function ModuleIcon({ config, onClick }: { config: ModuleConfig; onClick: () => void }) {
  return (
    <button type="button" className="sidebar-tile" onClick={onClick}>
      <IconSvg config={config} />
      <span>{config.label}</span>
    </button>
  )
}
