import { useState } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import RegionEditorPage from './pages/regionEditor/RegionEditorPage'
import LibraryPage from './pages/LibraryPage'
import GalleryPage from './pages/GalleryPage'
import OverviewModal from './pages/OverviewModal'
import SpeciesPanel from './pages/SpeciesPanel'
import DetailPanel from './pages/DetailPanel'
import TransitionOverlay from './components/TransitionOverlay'
import type { ModuleConfig } from './types'

function Placeholder({ title }: { title: string }) {
  return (
    <div className="w-full h-full bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="text-4xl mb-4">✦</div>
        <h1 className="text-2xl font-bold text-white/80 tracking-wider mb-2">{title}</h1>
        <p className="text-white/30 text-sm">页面构建中...</p>
      </div>
    </div>
  )
}

export default function App() {
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [speciesCategory, setSpeciesCategory] = useState<string | null>(null)
  const [panelItem, setPanelItem] = useState<ModuleConfig | null>(null)
  const [topDown, setTopDown] = useState(false)
  const [transitionActive, setTransitionActive] = useState(false)
  const navigate = useNavigate()

  /** 复合转场：覆盖层播完扫屏后跳转，随后覆盖层淡出露出新页面 */
  const runPageTransition = (to: string) => {
    if (transitionActive) return
    setTransitionActive(true)
    setTimeout(() => navigate(to), 700)
    setTimeout(() => setTransitionActive(false), 1500)
  }

  return (
    <>
      <Routes>
        <Route path="/" element={
          <HomePage
            onOpenOverview={() => setOverviewOpen(true)}
            onOpenSpecies={(category) => setSpeciesCategory(category)}
            onOpenDetail={(item) => setPanelItem(item)}
            onOpenLibrary={() => runPageTransition('/library')}
            onOpenGallery={() => runPageTransition('/gallery')}
            topDown={topDown}
            onExitTopDown={() => setTopDown(false)}
          />
        } />
        <Route path="/mapdraw" element={<RegionEditorPage />} />
        <Route path="/library" element={<LibraryPage onExit={() => runPageTransition('/')} />} />
        <Route path="/gallery" element={<GalleryPage onExit={() => runPageTransition('/')} />} />
        <Route path="*" element={<Placeholder title="未知页面" />} />
      </Routes>

      <div style={{
        transition: 'opacity 0.35s ease, transform 0.35s ease',
        opacity: topDown ? 0 : 1,
        transform: topDown ? 'translateX(60px)' : 'none',
        pointerEvents: topDown ? 'none' : 'auto',
      }}>
        {overviewOpen && <OverviewModal onClose={() => setOverviewOpen(false)} />}
        {speciesCategory !== null && (
          <SpeciesPanel
            category={speciesCategory}
            onClose={() => setSpeciesCategory(null)}
          />
        )}
        {panelItem && <DetailPanel knightId={panelItem.id} panelLabel={panelItem.label} onClose={() => setPanelItem(null)} />}
      </div>

      <TransitionOverlay active={transitionActive} />
    </>
  )
}
