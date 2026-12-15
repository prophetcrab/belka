import { useEffect, useState } from 'react'
import { getKnight } from '../data/knights'
import { getFaction } from '../data/factions'
import type { GeographyData } from '../data/geography'
import type { StarRangerMember } from '../data/starRanger'
import GeographyDetailView from './GeographyDetailView'
import CharacterDetailPanel from './detail/CharacterDetailPanel'
import { factionMenuConfig, knightMenuConfig, type MenuConfig } from './detail/menuConfig'
import RightPanelContent from './detail/RightPanelContent'
import DetailFrame, { type PanelProps } from './detail/DetailFrame'
import UnitBadge from './detail/UnitBadge'

function DetailNavigation({ menu, selected, onSelect }: {
  menu: MenuConfig
  selected: string
  onSelect: (label: string) => void
}) {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <nav className="detail-nav" aria-label="详情目录">
      <div className="detail-options">
        {menu.topItems.map(label => {
          const subs = menu.subMenus[label]
          const open = expanded === label
          return (
            <div className="detail-group" key={label}>
              <button
                aria-current={selected === label ? 'page' : undefined}
                aria-expanded={subs ? open : undefined}
                data-contains-current={subs?.includes(selected) || undefined}
                onClick={() => subs ? setExpanded(open ? null : label) : onSelect(label)}
              >
                {label}
                {subs && <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" fill="none" strokeWidth="1.5" />
                </svg>}
              </button>
              {open && (
                <div className="detail-subnav">
                  {subs.map(sub => (
                    <button key={sub} aria-current={selected === sub ? 'page' : undefined} onClick={() => onSelect(sub)}>
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </nav>
  )
}

export default function DetailPanel({ anchor, knightId, panelLabel, onClose }: PanelProps & {
  knightId: string
  panelLabel?: string
}) {
  const knight = getKnight(knightId)
  const faction = getFaction(knightId)
  const menu = knightMenuConfig[knightId] ?? factionMenuConfig[knightId]
  const [selected, setSelected] = useState(menu?.topItems[0] ?? '骑士团概述')
  const [member, setMember] = useState<StarRangerMember | null>(null)
  const [geography, setGeography] = useState<GeographyData>()
  const isGeography = knightId.startsWith('g_') && !knight && !faction

  useEffect(() => {
    if (!isGeography) return
    const controller = new AbortController()
    fetch(`/api/geography/${knightId}`, { signal: controller.signal })
      .then(r => r.json())
      .then(j => { if (j.code === 200 && j.data) setGeography(j.data) })
      .catch(() => setGeography(undefined))
    return () => controller.abort()
  }, [knightId, isGeography])

  if (geography) return <GeographyDetailView data={geography} onClose={onClose} />

  return (
    <DetailFrame anchor={anchor} title={knight?.name ?? faction?.name ?? panelLabel ?? '详情'}
      onClose={onClose} onEscape={member ? () => setMember(null) : onClose}>
      {menu && menu.topItems.length > 1 && (
        <DetailNavigation menu={menu} selected={selected} onSelect={label => {
          setSelected(label)
          setMember(null)
        }} />
      )}
      <section className="detail-section">
        {member ? (
          <CharacterDetailPanel key={member.id} member={member} unit={selected} onBack={() => setMember(null)} />
        ) : (
          <>
            <div className="detail-heading">
              <UnitBadge unit={selected} />
              <h3>{selected}</h3>
            </div>
            <div className="detail-scroll" key={selected}>
              {faction ? (
                <p className="detail-description">{faction.description}</p>
              ) : (
                <RightPanelContent knight={knight} selected={selected} onSelectMember={setMember} />
              )}
            </div>
          </>
        )}
      </section>
    </DetailFrame>
  )
}
