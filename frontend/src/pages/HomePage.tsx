import Sidebar from '../sidebar/Sidebar'
import GalaxyCanvas from '../galaxy/GalaxyCanvas'

export default function HomePage() {
  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {/* 左侧模块菜单 */}
      <Sidebar />

      {/* 右侧 —— 银河天空球 */}
      <GalaxyCanvas />
    </div>
  )
}
