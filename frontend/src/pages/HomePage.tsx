import { useRef, useState } from 'react'
import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import DetailPanel from './DetailPanel'
import SpeciesPanel from './SpeciesPanel'
import type { ModuleConfig } from '../types'

type Panel = { type: 'detail'; item: ModuleConfig } | { type: 'species'; category: string }

export default function HomePage({ onOpenLibrary, onOpenGallery, topDown, onExitTopDown }: {
  onOpenLibrary: () => void
  onOpenGallery: () => void
  topDown: boolean
  onExitTopDown: () => void
}) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const sidebar = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const showDetail = !topDown && panel?.type === 'detail'

  return (
    <div className="galaxy-home relative w-full h-full bg-black overflow-hidden" data-detail-open={showDetail || undefined}>
      <Sidebar
        anchor={sidebar}
        onOpenSpecies={category => setPanel({ type: 'species', category })}
        onOpenDetail={item => setPanel({ type: 'detail', item })}
        onOpenLibrary={onOpenLibrary}
        onOpenGallery={onOpenGallery}
        topDown={topDown}
      />
      <GalaxyCanvas
        sidebar={sidebar}
        detail={showDetail ? detail : null}
        panelOpen={panel !== null}
        topDown={topDown}
        onExitTopDown={onExitTopDown}
      />
      {showDetail && (
        <DetailPanel
          key={panel.item.id}
          anchor={detail}
          knightId={panel.item.id}
          panelLabel={panel.item.label}
          onClose={() => setPanel(null)}
        />
      )}
      {!topDown && panel?.type === 'species' && (
        <SpeciesPanel category={panel.category} onClose={() => setPanel(null)} />
      )}
    </div>
  )
}
