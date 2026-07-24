import { NavLink } from 'react-router-dom'

const LINKS = [
  { to: '/', label: '首页' },
  { to: '/world', label: '世界观' },
  { to: '/factions', label: '势力' },
  { to: '/characters', label: '角色' },
]

/** 顶部导航栏：悬浮覆盖模式 */
export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-8 py-4 bg-black/20 backdrop-blur-md">
      <NavLink to="/" className="text-xl font-bold tracking-wider text-purple-300 hover:text-purple-200 transition-colors">
        ✦ BELKA
      </NavLink>
      <div className="flex gap-6">
        {LINKS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `text-sm tracking-wide transition-colors duration-300 ${
                isActive
                  ? 'text-white'
                  : 'text-gray-400 hover:text-white'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
