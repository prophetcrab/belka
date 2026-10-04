import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import ImperialClock from '../components/ImperialClock'
import type { ModuleConfig } from '../types'

export default function HomePage({
  onOpenSpecies,
  onOpenDetail,
  onOpenLibrary,
  onOpenGallery,
  topDown,
  onExitTopDown,
  panelOpen = false,
}: {
  onOpenSpecies: (category: string) => void
  onOpenDetail: (item: ModuleConfig) => void
  onOpenLibrary: (docCode?: string) => void
  onOpenGallery: () => void
  topDown: boolean
  onExitTopDown: () => void
  /** 右侧详情/物种面板开启时，隐藏时钟 HUD，避免与面板重叠 */
  panelOpen?: boolean
}) {
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <Sidebar
        onOpenSpecies={onOpenSpecies}
        onOpenDetail={onOpenDetail}
        onOpenLibrary={onOpenLibrary}
        onOpenGallery={onOpenGallery}
        topDown={topDown}
      />
      <GalaxyCanvas topDown={topDown} onExitTopDown={onExitTopDown} />
      <ImperialClock hidden={topDown || panelOpen} />
    </div>
  )
}
