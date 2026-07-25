import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import type { ModuleConfig } from '../types'

export default function HomePage({
  onOpenOverview,
  onOpenDetail,
}: {
  onOpenOverview: () => void
  onOpenDetail: (item: ModuleConfig) => void
}) {
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <Sidebar onOpenOverview={onOpenOverview} onOpenDetail={onOpenDetail} />
      <GalaxyCanvas />
    </div>
  )
}
