import type { ModuleConfig } from '../types'

const C = 'currentColor'

function IconSvg({ config }: { config: ModuleConfig }) {
  const cls = 'w-12 h-12'
  switch (config.geometry) {
    case 'map':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 12 18 7 30 12 42 7V36L30 41 18 36 6 41Z" />
          <path d="M18 7V36 M30 12V41" opacity=".55" />
          <path d="M10 29 23 20 35 25" strokeDasharray="3 3" />
          <circle cx="36" cy="25" r="2.5" fill={C} />
        </svg>
      )
    case 'bulletin':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 6H29L38 15V42H10Z M29 6V15H38" />
          <path d="M16 15H22 M16 22H32 M16 28H32 M16 34H25" opacity=".75" />
        </svg>
      )
    case 'hierarchy':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M24 6 30 12 24 18 18 12Z M5 31H13V39H5Z M20 31H28V39H20Z M35 31H43V39H35Z" />
          <path d="M24 18V31 M9 31V24H39V31" opacity=".65" />
        </svg>
      )
    case 'government':
      return (
        <svg viewBox="0 0 48 48" className={cls} fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 18 24 7 43 18Z M8 36H40 M5 40H43" opacity="0.94" />
          <path d="M12 22V32 M20 22V32 M28 22V32 M36 22V32" opacity="0.75" />
          <circle cx="24" cy="13" r="1.7" fill={C} stroke="none" />
        </svg>
      )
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

export default function ModuleIcon({ config, onClick, active }: { config: ModuleConfig; onClick: () => void; active?: boolean }) {
  return (
    <button type="button" className="sidebar-tile" onClick={onClick} aria-current={active ? 'page' : undefined}>
      <IconSvg config={config} />
      <span>{config.label}</span>
    </button>
  )
}
