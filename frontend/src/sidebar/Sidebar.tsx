import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MODULES, COLUMNS } from './config'
import ModuleIcon, { EmptySlot } from './ModuleIcon'
import type { ModuleConfig } from '../types'

type GridItem =
  | { type: 'module'; config: ModuleConfig }
  | { type: 'empty' }

function buildAllItems(): GridItem[] {
  return MODULES.map((m) => ({ type: 'module', config: m }))
}

const ROWS = 2
const PER_PAGE = COLUMNS * ROWS

import { SUB_MENUS } from '../data/navigation'

export default function Sidebar({ onOpenOverview, onOpenDetail, topDown, onEnterTopDown }: {
  onOpenOverview: () => void
  onOpenDetail: (item: ModuleConfig) => void
  topDown: boolean
  onEnterTopDown: () => void
}) {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const [panelHovered, setPanelHovered] = useState(false)
  const [subMenu, setSubMenu] = useState<string | null>(null)

  const allItems = buildAllItems()
  const totalPages = Math.ceil(allItems.length / PER_PAGE)
  const pageItems = allItems.slice(page * PER_PAGE, (page + 1) * PER_PAGE)

  // 子菜单项构建（不补空位）
  const subItems = subMenu ? SUB_MENUS[subMenu] ?? [] : []
  const subAllItems: GridItem[] = subItems.map(m => ({ type: 'module' as const, config: m }))

  return (
    <div
      className="fixed z-20"
      style={{
        left: '4vw', top: '10vh', bottom: '24vh',
        width: 510,
        perspective: '900px',
        perspectiveOrigin: '45% 25%',
        transform: topDown ? 'translateX(-120%)' : 'none',
        transition: 'transform 0.6s ease',
        pointerEvents: topDown ? 'none' : 'auto',
      }}
    >
      <div style={{
        width: '100%', height: '100%',
        transform: panelHovered
          ? 'rotateY(14deg) rotateX(3deg) scale(1.01)'
          : 'rotateY(18deg) rotateX(5deg) scale(1)',
        transition: 'transform 0.5s ease',
        transformStyle: 'preserve-3d',
      }}>
        {/* ====== 外发光 ====== */}
        <div style={{
          position: 'absolute', inset: -8, borderRadius: 22,
          background: panelHovered ? 'rgba(6,182,212,0.18)' : 'rgba(6,182,212,0.06)',
          filter: 'blur(14px)',
          pointerEvents: 'none',
          transition: 'all 0.5s ease',
        }} />

        {/* ====== 第1层：外层玻璃面板 ====== */}
        <div
          onMouseEnter={() => setPanelHovered(true)}
          onMouseLeave={() => setPanelHovered(false)}
          style={{
            width: '100%', height: '100%',
            borderRadius: 16, position: 'relative',
            border: panelHovered
              ? '1px solid rgba(6,182,212,0.5)'
              : '1px solid rgba(6,182,212,0.25)',
            background: panelHovered
              ? 'rgba(0,25,38,0.35)'
              : 'rgba(0,20,30,0.25)',
            backdropFilter: 'blur(8px)',
            boxShadow: panelHovered
              ? '0 0 80px -20px rgba(6,182,212,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.2)'
              : '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.12)',
            transition: 'all 0.5s ease',
          }}
        >
          {/* 顶部反光 */}
          <div style={{
            position: 'absolute', top: 0, left: '8%', right: '8%', height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)',
            pointerEvents: 'none',
          }} />

          {/* ====== 第2层：高亮描边线 1 ====== */}
          <div style={{
            position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none',
            border: '1.5px solid rgba(6,182,212,0.8)',
            boxShadow: `
              0 0 20px -4px rgba(6,182,212,0.6),
              0 0 40px -10px rgba(6,182,212,0.3),
              inset 0 0 24px -10px rgba(6,182,212,0.4)
            `,
          }} />
          {/* ====== 第2层：高亮描边线 2 ====== */}
          <div style={{
            position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.45)',
            boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
          }} />

          {/* ====== 第3层：图标承载面板 ====== */}
          <div style={{
            position: 'absolute', inset: 10,
            borderRadius: 10,
            background: 'rgba(0,20,28,0.75)',
            border: '1px solid rgba(6,182,212,0.2)',
            boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
          }}>
            <style>{`
              @keyframes slideIn {
                from { opacity: 0; transform: translateX(20px); }
                to   { opacity: 1; transform: translateX(0); }
              }
            `}</style>
            <div
              key={subMenu || 'main'}
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
                gridAutoRows: 'max-content',
                gap: 12, padding: 12,
                alignContent: 'start',
                animation: 'slideIn 0.3s ease',
              }}
            >
              {subMenu ? (
                <>
                  <button
                    onClick={() => {
                      const parts = subMenu!.split('/')
                      parts.pop()
                      setSubMenu(parts.length > 0 ? parts.join('/') : null)
                    }}
                    className="cursor-pointer flex items-center gap-1"
                    style={{
                      gridColumn: '1 / -1',
                      background: 'none', border: 'none',
                      color: 'rgba(6, 182, 212, 0.76)', fontSize: 13,
                      padding: '0 0 4px 0',
                    }}
                  >
                    ◂ 返回
                  </button>
                  {subAllItems.map((item, i) =>
                    item.type === 'module' && item.config ? (
                      <ModuleIcon key={item.config.id} config={item.config}
                        onClick={() => {
                          if (item.config!.id === 'g_regions') {
                            onEnterTopDown()
                            return
                          }
                          const deeperKey = `${subMenu}/${item.config!.id.replace(/^[a-z]_/, '')}`
                          if (SUB_MENUS[deeperKey]) {
                            setSubMenu(deeperKey)
                          } else if ((item.config!.id.startsWith('k_') || item.config!.id.startsWith('pb_') || item.config!.id.startsWith('f_') || item.config!.id.startsWith('g_')) && item.config!.id !== 'g_regions') {
                            onOpenDetail(item.config)
                          } else {
                            navigate(item.config!.route)
                          }
                        }} />
                    ) : (
                      <EmptySlot key={`se-${i}`} />
                    ),
                  )}
                </>
              ) : (
                pageItems.map((item, i) =>
                  item.type === 'module' && item.config ? (
                    <ModuleIcon key={item.config.id} config={item.config}
                      onClick={() => {
                        if (item.config!.id === 'world') onOpenOverview()
                        else if (item.config!.id === 'factions') setSubMenu('factions')
                        else if (item.config!.id === 'characters') setSubMenu('characters')
                        else if (item.config!.id === 'politics') setSubMenu('politics')
                        else if (item.config!.id === 'geography') setSubMenu('geography')
                        else navigate(item.config!.route)
                      }} />
                  ) : (
                    <EmptySlot key={`e-${i}`} />
                  ),
                )
              )}
            </div>

            {/* 分隔线 + 地图绘制（仅主菜单） */}
            {!subMenu && (
              <div style={{ padding: '0 12px' }}>
                <div style={{
                  height: 1,
                  background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.3), transparent)',
                }} />
                <div style={{ padding: '8px 0' }}>
                  <ModuleIcon
                    config={{
                      id: 'mapdraw',
                      label: '地图绘制',
                      route: '/mapdraw',
                      geometry: 'torusKnot',
                      color: '#10b981',
                      accentColor: '#34d399',
                    }}
                    onClick={() => navigate('/mapdraw')}
                  />
                </div>
              </div>
            )}

            {!subMenu && totalPages > 1 && (
              <div style={{
                display: 'flex', justifyContent: 'center', gap: 8,
                padding: '6px 0 10px',
              }}>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i)}
                    style={{
                      width: 8, height: 8, borderRadius: '50%',
                      border: 'none', cursor: 'pointer',
                      background: i === page ? 'rgba(6,182,212,0.9)' : 'rgba(6,182,212,0.2)',
                      boxShadow: i === page ? '0 0 10px rgba(6,182,212,0.7)' : 'none',
                      transition: 'all 0.3s',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
