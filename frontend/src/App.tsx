import { lazy, Suspense, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import { M34_PATH } from './data/navigation'

const RegionEditorPage = lazy(() => import('./pages/regionEditor/RegionEditorPage'))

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
  const [topDown, setTopDown] = useState(false)
  const home = <HomePage topDown={topDown} onExitTopDown={() => setTopDown(false)} />

  return (
    <Routes>
      <Route path="/" element={home} />
      <Route path={M34_PATH} element={home} />
      <Route path="/library" element={home} />
      <Route path="/gallery" element={home} />
      <Route path="/mapdraw" element={<Suspense fallback={null}><RegionEditorPage /></Suspense>} />
      <Route path="*" element={<Placeholder title="未知页面" />} />
    </Routes>
  )
}
