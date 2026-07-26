import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import MapDrawPage from './pages/MapDrawPage'
import OverviewModal from './pages/OverviewModal'
import DetailPanel from './pages/DetailPanel'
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
  const [panelItem, setPanelItem] = useState<ModuleConfig | null>(null)

  return (
    <>
      <Routes>
        <Route path="/" element={
          <HomePage
            onOpenOverview={() => setOverviewOpen(true)}
            onOpenDetail={(item) => setPanelItem(item)}
          />
        } />
        <Route path="/factions" element={<Placeholder title="势力" />} />
        <Route path="/characters" element={<Placeholder title="角色" />} />
        <Route path="/mapdraw" element={<MapDrawPage />} />
        <Route path="*" element={<Placeholder title="未知页面" />} />
      </Routes>

      {overviewOpen && <OverviewModal onClose={() => setOverviewOpen(false)} />}
      {panelItem && <DetailPanel knightId={panelItem.id} panelLabel={panelItem.label} onClose={() => setPanelItem(null)} />}
    </>
  )
}
