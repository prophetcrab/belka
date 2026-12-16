import { useState, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { GOVERNMENT_ITEMS, SUB_MENUS, type GovernmentItem } from '../data/navigation'
import type { ModuleConfig } from '../types'
import { MODULES, COLUMNS } from './config'
import ModuleIcon from './ModuleIcon'
import './sidebar.css'

const PER_PAGE = COLUMNS * 2
const MAP_EDITOR: ModuleConfig = {
  id: 'mapdraw', label: '地图绘制', route: '/mapdraw',
  geometry: 'torusKnot', color: '#10b981', accentColor: '#34d399',
}

export default function Sidebar({ anchor, government, onSelectGovernment, onOpenSpecies, onOpenDetail, onOpenLibrary, onOpenGallery, topDown }: {
  anchor: RefObject<HTMLDivElement | null>
  government?: GovernmentItem
  onSelectGovernment: (item: GovernmentItem | null) => void
  onOpenSpecies: (category: string) => void
  onOpenDetail: (item: ModuleConfig) => void
  onOpenLibrary: () => void
  onOpenGallery: () => void
  topDown: boolean
}) {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const [subMenu, setSubMenu] = useState<string | null>(government ? 'government' : null)
  const totalPages = Math.ceil(MODULES.length / PER_PAGE)
  const items = subMenu ? SUB_MENUS[subMenu] : MODULES.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
  const columns = { gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }

  function open(item: ModuleConfig) {
    if (subMenu === 'government') {
      const section = GOVERNMENT_ITEMS.find(entry => entry.id === item.id)
      if (section) onSelectGovernment(section)
      return
    }
    if (subMenu === 'species') return onOpenSpecies(item.label)
    const key = subMenu ? `${subMenu}/${item.id.replace(/^[a-z]_/, '')}` : item.id
    if (SUB_MENUS[key]) {
      if (key === 'government') onSelectGovernment(null)
      setSubMenu(key)
    } else if (item.id.startsWith('k_') || item.id.startsWith('f_')) onOpenDetail(item)
    else if (item.id === 'library') onOpenLibrary()
    else if (item.id === 'gallery') onOpenGallery()
    else navigate(item.route)
  }

  function back() {
    if (government) onSelectGovernment(null)
    setSubMenu(subMenu?.split('/').slice(0, -1).join('/') || null)
  }

  return (
    <div className="sidebar-stage" ref={anchor} inert={topDown}>
      <nav className="sidebar-face" aria-label="主菜单">
        {subMenu && (
          <button className="sidebar-back" onClick={back}>
            ◂ 返回
          </button>
        )}
        <div className="sidebar-grid" style={columns} key={subMenu || page}>
          {items.map(item => (
            <ModuleIcon key={item.id} config={item} active={government?.id === item.id} onClick={() => open(item)} />
          ))}
        </div>
        {!subMenu && (
          <div className="sidebar-foot" style={columns}>
            <ModuleIcon config={MAP_EDITOR} onClick={() => open(MAP_EDITOR)} />
          </div>
        )}
        {!subMenu && totalPages > 1 && (
          <div className="sidebar-pages">
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i} aria-label={`第 ${i + 1} 页`} aria-current={i === page} onClick={() => setPage(i)} />
            ))}
          </div>
        )}
      </nav>
    </div>
  )
}
