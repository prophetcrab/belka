import './hangquSidebar.css'
import type { StarRegion } from '../types/map'
import { regionDistricts, regionRoutes } from '../api/map'
import { useResource } from '../hooks/useResource'

function HangquItem({ name, note }: { name: string; note: string }) {
  return (
    <div
      className="hangqu-sidebar-item"
    >
      <div className="hangqu-sidebar-name">
        {name}
      </div>
      <div className="hangqu-sidebar-note">
        {note}
      </div>
    </div>
  )
}

/** 航区/航道 动态列表 */
function HangquList({ title, region }: { title: string; region: StarRegion }) {
  const { data: items } = useResource(title === '航区' ? regionDistricts : regionRoutes, region.id)

  return (
    <div className="hangqu-sidebar-list">
      {items?.map(item => (
        <HangquItem key={item.name} name={item.name}
          note={item.cell_index == null || item.name.startsWith('航区 ') ? region.name
            : `${region.name} · ${String(item.cell_index + 1).padStart(3, '0')}`} />
      ))}
    </div>
  )
}

/** 航区侧边栏 */
function HangquSidebar({ title, region, onClose }: { title: string; region: StarRegion; onClose: () => void }) {
  return (
    <div
      className="pointer-events-auto flex-shrink-0 hangqu-sidebar-frame"
    >
      <div
        className="hangqu-sidebar-body"
      >
        <div className="hangqu-sidebar-glow" />
        <div className="hangqu-sidebar-glass">
          <div className="hangqu-sidebar-rim" />
          <div className="hangqu-sidebar-border" />
          <div className="hangqu-sidebar-reflection" />

          <button
            onClick={onClose}
            className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all hangqu-sidebar-close"
          >
            ✕
          </button>

          <div className="relative z-10 h-full overflow-y-auto hangqu-sidebar-content">
            <h2 className="hangqu-sidebar-title">
              {title}
            </h2>
            <HangquList key={title} title={title} region={region} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default HangquSidebar
