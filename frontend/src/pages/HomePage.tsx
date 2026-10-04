import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import ImperialClock from '../components/ImperialClock'
import type { ModuleConfig } from '../types'

export default function HomePage({
  onOpenOverview,
  onOpenSpecies,
  onOpenDetail,
  onOpenLibrary,
  onOpenGallery,
  topDown,
  onExitTopDown,
}: {
  onOpenOverview: () => void
  onOpenSpecies: (category: string) => void
  onOpenDetail: (item: ModuleConfig) => void
  onOpenLibrary: () => void
  onOpenGallery: () => void
  topDown: boolean
  onExitTopDown: () => void
}) {
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <Sidebar
        onOpenOverview={onOpenOverview}
        onOpenSpecies={onOpenSpecies}
        onOpenDetail={onOpenDetail}
        onOpenLibrary={onOpenLibrary}
        onOpenGallery={onOpenGallery}
        topDown={topDown}
      />
      <GalaxyCanvas topDown={topDown} onExitTopDown={onExitTopDown} />
      <ImperialClock hidden={topDown} />
    </div>
  )
}
