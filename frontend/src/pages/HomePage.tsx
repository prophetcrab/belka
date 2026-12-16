import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useMatch, useNavigate } from 'react-router-dom'
import LibraryPanel from './library/LibraryPanel'
import GalleryPanel from './GalleryPanel'
import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'
import { useRegions } from '../galaxy/useRegions'
import { GOVERNMENT_ITEMS, M34_PATH, type GovernmentItem } from '../data/navigation'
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

const overview = GOVERNMENT_ITEMS.find(item => item.id === 'gov_overview')!

export default function HomePage({ topDown, onExitTopDown }: {
  topDown: boolean
  onExitTopDown: () => void
}) {
  const galaxy = !!useMatch(M34_PATH)
  const [selection, setPanel] = useState<Panel | null>(null)
  const panel: Panel | null = galaxy ? { type: 'government', item: overview } : selection
  const regions = useRegions()
  const belka = useMemo(() => regions.filter(isBelkaRegion), [regions])
  const sidebar = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const showDetail = !topDown && panel !== null && panel.type !== 'species'
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()

  function selectGovernment(item: GovernmentItem | null) {
    setPanel(item ? { type: 'government', item } : null)
    if (galaxy) navigate('/', { replace: true })
  }
  const close = () => selectGovernment(null)
  // 直接打开档案也能回到概览，不会退到站外。
  function backToOverview() {
    if (state?.fromOverview && selection?.type === 'government' && selection.item.id === overview.id) navigate(-1)
    else selectGovernment(overview)
  }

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
        onSelectGovernment={selectGovernment}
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
          regions={belka}
          onBack={galaxy ? backToOverview : undefined}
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
