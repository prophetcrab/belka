import { Suspense } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'

export default function HomePage() {
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {/* 顶部导航（悬浮覆盖） */}
      <Navbar />

      {/* 左侧模块菜单 */}
      <Sidebar />

      {/* 右侧银河画布（全屏背景） */}
      <Suspense fallback={
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="w-10 h-10 border-2 border-purple-400 rounded-full border-t-transparent animate-spin" />
        </div>
      }>
        <GalaxyCanvas />
      </Suspense>
    </div>
  )
}
