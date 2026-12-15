import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import LibraryPanel from './library/LibraryPanel'
import GalleryPanel from './GalleryPanel'
import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import { useRegions } from '../galaxy/useRegions'
import type { GovernmentItem } from '../data/navigation'
import { isBelkaRegion } from '../data/starRegions'
import GovernmentPanel from './GovernmentPanel'
import DetailPanel from './DetailPanel'
import SpeciesPanel from './SpeciesPanel'
import type { ModuleConfig } from '../types'

type Panel =
  | { type: 'government'; item: GovernmentItem }
  | { type: 'detail'; item: ModuleConfig }
  | { type: 'species'; category: string }
  | { type: 'library'; docCode?: string }
  | { type: 'gallery' }

export default function HomePage({ topDown, onExitTopDown }: {
  topDown: boolean
  onExitTopDown: () => void
}) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const regions = useRegions()
  const sidebar = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const showDetail = !topDown && panel !== null && panel.type !== 'species'
  const close = () => setPanel(null)
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  // 旧收藏链接只用于打开对应面板，之后恢复首页地址。
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '').toLowerCase()
    if (path === '/library') {
      setPanel({ type: 'library', docCode: new URLSearchParams(search).get('doc') ?? undefined })
    } else if (path === '/gallery') {
      setPanel({ type: 'gallery' })
    } else return
    navigate('/', { replace: true })
  }, [pathname, search, navigate])

  return (
    <div className="galaxy-home relative w-full h-full bg-black overflow-hidden" data-detail-open={showDetail || undefined}>
      <Sidebar
        anchor={sidebar}
        government={panel?.type === 'government' ? panel.item : undefined}
        onSelectGovernment={item => setPanel(item ? { type: 'government', item } : null)}
        onOpenSpecies={category => setPanel({ type: 'species', category })}
        onOpenDetail={item => setPanel({ type: 'detail', item })}
        onOpenLibrary={() => setPanel({ type: 'library' })}
        onOpenGallery={() => setPanel({ type: 'gallery' })}
        topDown={topDown}
      />
      <GalaxyCanvas
        regions={regions}
        sidebar={sidebar}
        detail={showDetail ? detail : null}
        panelOpen={panel !== null}
        topDown={topDown}
        onExitTopDown={onExitTopDown}
      />
      {showDetail && panel.type === 'government' && (
        <GovernmentPanel
          key={panel.item.id}
          anchor={detail}
          item={panel.item}
          regions={regions.filter(isBelkaRegion)}
          onClose={close}
        />
      )}
      {showDetail && panel.type === 'library' && (
        <LibraryPanel anchor={detail} onClose={close} docCode={panel.docCode} />
      )}
      {showDetail && panel.type === 'gallery' && (
        <GalleryPanel anchor={detail} onClose={close} />
      )}
      {showDetail && panel.type === 'detail' && (
        <DetailPanel
          key={panel.item.id}
          anchor={detail}
          knightId={panel.item.id}
          panelLabel={panel.item.label}
          onClose={close}
        />
      )}
      {!topDown && panel?.type === 'species' && (
        <SpeciesPanel category={panel.category} onClose={close} />
      )}
    </div>
  )
}
