import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MODULES, COLUMNS } from './config'
import ModuleIcon, { EmptySlot } from './ModuleIcon'
import type { ModuleConfig } from '../types'

type GridItem =
  | { type: 'module'; config: ModuleConfig }
  | { type: 'empty' }

function buildAllItems(): GridItem[] {
  const items: GridItem[] = MODULES.map((m) => ({ type: 'module', config: m }))
  const rem = items.length % COLUMNS
  if (rem > 0) {
    for (let i = 0; i < COLUMNS - rem; i++) items.push({ type: 'empty' })
  }
  return items
}

const ROWS = 2
const PER_PAGE = COLUMNS * ROWS

export default function Sidebar() {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)

  const allItems = buildAllItems()
  const totalPages = Math.ceil(allItems.length / PER_PAGE)
  const pageItems = allItems.slice(page * PER_PAGE, (page + 1) * PER_PAGE)

  return (
    <div
      className="fixed z-20"
      style={{
        left: '4vw', top: '10vh', bottom: '24vh',
        width: 510,
        perspective: '900px',
        perspectiveOrigin: '45% 25%',
      }}
    >
      <div style={{
        width: '100%', height: '100%',
        transform: 'rotateY(18deg) rotateX(5deg)',
        transformStyle: 'preserve-3d',
      }}>
        {/* ====== 第1层：外层玻璃面板 ====== */}
        <div style={{
          width: '100%', height: '100%',
          borderRadius: 16, position: 'relative',
          background: `
            linear-gradient(135deg, rgba(6,182,212,0.06) 0%, transparent 50%, rgba(6,182,212,0.04) 100%),
            rgba(0,0,0,0.12)
          `,
          backdropFilter: 'blur(6px)',
          boxShadow: `
            0 20px 60px -20px rgba(0,0,0,0.6),
            0 0 40px -15px rgba(6,182,212,0.1),
            inset 0 1px 0 rgba(255,255,255,0.04)
          `,
        }}>
          {/* 屏幕顶部反光 */}
          <div style={{
            position: 'absolute', top: 0, left: '10%', right: '10%', height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
            pointerEvents: 'none',
          }} />

          {/* ====== 第2层：高亮描边线 1 ====== */}
          <div style={{
            position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.7)',
            boxShadow: '0 0 18px -4px rgba(6,182,212,0.5), inset 0 0 24px -10px rgba(6,182,212,0.35)',
          }} />
          {/* ====== 第2层：高亮描边线 2 ====== */}
          <div style={{
            position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.35)',
            boxShadow: '0 0 8px -2px rgba(6,182,212,0.25)',
          }} />

          {/* ====== 第3层：图标承载面板 ====== */}
          <div style={{
            position: 'absolute', inset: 10,
            borderRadius: 10,
            background: 'rgba(0,16,24,0.65)',
            border: '1px solid rgba(6,182,212,0.15)',
            boxShadow: 'inset 0 0 40px -20px rgba(6,182,212,0.08)',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* 图标网格 */}
            <div style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
              gridAutoRows: 'max-content',
              gap: 12, padding: 12,
              alignContent: 'start',
            }}>
              {pageItems.map((item, i) =>
                item.type === 'module' && item.config ? (
                  <ModuleIcon key={item.config.id} config={item.config}
                    onClick={() => navigate(item.config!.route)} />
                ) : (
                  <EmptySlot key={`e-${i}`} />
                ),
              )}
            </div>

            {/* 翻页 */}
            {totalPages > 1 && (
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
                      background: i === page ? 'rgba(6,182,212,0.8)' : 'rgba(6,182,212,0.2)',
                      boxShadow: i === page ? '0 0 8px rgba(6,182,212,0.6)' : 'none',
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
