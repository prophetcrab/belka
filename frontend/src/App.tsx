import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'

/** 占位页面 */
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
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/world" element={<Placeholder title="世界观" />} />
      <Route path="/factions" element={<Placeholder title="势力" />} />
      <Route path="/characters" element={<Placeholder title="角色" />} />
    </Routes>
  )
}
