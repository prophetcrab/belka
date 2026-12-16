import { useState } from 'react'
import { PLANET_TYPE_COLORS } from '../../styles/worldPalette'
import { beltPosition, bodyStats, bodyTypeLabel, diameterLabel } from './system/appearance'
import { affiliationLabel } from './affiliations'
import { ROYAL_ORBIT, STAR_LABELS } from '../../data/worldOptions'
import type { World, Planet, Satellite, City } from '../../types/map'
import { Card, CardTitle, HoverCell } from '../../components/DetailCards'
import './worldInfoPanel.css'

export default function WorldInfoPanel({ world }: { world: World }) {
  const { stars, planets } = world
  const satellites = planets.flatMap(p => p.satellites)
  const facilities = satellites.filter(s => s.type === '人工构造体' || s.type === ROYAL_ORBIT).length
  const totalCities = [...planets, ...satellites].reduce((sum, body) => sum + body.cities.length, 0)

  return (
    <div className="ed-preview-scroll">
      {/* 标题 */}
      <div>
        <h2 className="ed-world-name">
          {world.name || '(未命名)'}
        </h2>
        <div className="ed-world-meta">
          {world.affiliation && (
            <span className="ed-affiliation">
              {affiliationLabel(world.affiliation)}
            </span>
          )}
        </div>
      </div>

      {/* 统计概览 */}
      <div className="ed-stats">
        <StatBadge label="恒星" value={stars.length} />
        <StatBadge label="行星" value={planets.length} />
        <StatBadge label="小行星带" value={world.belts.length} />
        <StatBadge label="天然卫星" value={satellites.length - facilities} />
        <StatBadge label="轨道设施" value={facilities} />
        <StatBadge label="城市" value={totalCities} />
      </div>

      {/* 简介 */}
      {world.description && (
        <Card>
          <CardTitle>简介</CardTitle>
          <p className="ed-world-description">
            {world.description}
          </p>
        </Card>
      )}

      {/* 恒星 */}
      <Card>
        <CardTitle>{`恒星 · ${stars.length}`}</CardTitle>
        <div className="ed-stars">
          {stars.map((s, i) => (
            <HoverCell key={i}>
              <div className="ed-star">
                <span className="ed-star-title">
                  {s.name || '(未命名)'}
                </span>
                <span className="ed-star-class" style={{ background: `${s.color}18`, color: s.color }}>
                  {STAR_LABELS[s.type] || s.type}
                </span>
                {s.diameter && <small>{diameterLabel(s.diameter)}</small>}
              </div>
            </HoverCell>
          ))}
        </div>
      </Card>

      {!!world.belts.length && <Card>
        <CardTitle>{'小行星带 · ' + world.belts.length}</CardTitle>
        {world.belts.map((b, i) => <div key={i} className="ed-tight-stack">
          <span>{b.name || '小行星带 ' + (i + 1)} · {b.material}</span>
          <small>{beltPosition(b.after)}　带宽 {b.width}%　密度 {b.density}%</small>
        </div>)}
      </Card>}

      {/* 行星 */}
      <Card>
        <CardTitle>{`行星 · ${planets.length}`}</CardTitle>
        {planets.length === 0 ? (
          <div className="ed-planets-empty">
            此恒星系暂无行星数据
          </div>
        ) : (
          <div className="ed-planets">
            {planets.map((p, pi) => (
              <PlanetDetail key={pi} planet={p} index={pi} />
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function PlanetDetail({ planet: p, index }: { planet: Planet; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const typeColor = PLANET_TYPE_COLORS[p.type] || 'rgba(180,200,220,0.4)'
  const detailCount = p.satellites.length + p.cities.length

  return (
    <div className="ed-planet">
      <button type="button" className="ed-planet-header" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span className="ed-planet-arrow" data-expanded={expanded}>▶</span>
        <span className="ed-planet-number">
          #{index + 1}
        </span>
        <span className="ed-planet-title" data-named={!!p.name}>{p.name || '(未命名行星)'}</span>
        <span className="ed-planet-type" style={{ color: typeColor }}>
          {p.type === '人工构造体' ? p.structure || '太空港' : bodyTypeLabel(p.type, p.cityType)}
        </span>
        {detailCount > 0 && <span className="ed-planet-count">+{detailCount}</span>}
      </button>
      {expanded && (
        <div className="ed-planet-body">
          <div className="ed-planet-stats">
            {bodyStats(p).map(([label, value]) => <StatCell key={label} label={label} value={value} />)}
          </div>
          {/* 适应物种 */}
          {p.species.length > 0 && (
            <div>
              <div className="ed-species-heading">适应物种</div>
              <div className="ed-species-list">
                {p.species.map(sp => (
                  <span key={sp} className="ed-species-chip">{sp}</span>
                ))}
              </div>
            </div>
          )}

          {/* 简介 */}
          {p.description && (
            <div className="ed-planet-description">
              {p.description}
            </div>
          )}

          {/* 势力 */}
          {p.affiliation && (
            <div className="ed-planet-owner">
              {affiliationLabel(p.affiliation)}
            </div>
          )}

          {/* 城市 */}
          {p.cities.length > 0 && (
            <div>
              <div className="ed-species-heading">城市</div>
              <div className="ed-cities">
                {p.cities.map((c, ci) => (
                  <CityItem key={ci} city={c} />
                ))}
              </div>
            </div>
          )}

          {/* 卫星 */}
          {p.satellites.length > 0 && (
            <div>
              <div className="ed-species-heading">卫星与轨道设施</div>
              <div className="ed-tight-stack">
                {p.satellites.map((sat, si) => (
                  <SatelliteDetail key={si} sat={sat} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SatelliteDetail({ sat }: { sat: Satellite }) {
  const [expanded, setExpanded] = useState(false)
  const typeColor = PLANET_TYPE_COLORS[sat.type] || 'rgba(160,190,210,0.3)'
  const stats = bodyStats(sat)
  const hasDetails = !!(stats.length || sat.affiliation || sat.description || sat.species.length || sat.cities.length)

  return (
    <div className="ed-satellite">
      <button type="button" className="ed-satellite-header" aria-expanded={expanded} disabled={!hasDetails}
        data-interactive={hasDetails} onClick={() => setExpanded(!expanded)}>
        <span className="ed-satellite-arrow" data-expanded={expanded} data-interactive={hasDetails}>▶</span>
        <span className="ed-satellite-dot" />
        <span className="ed-satellite-title" data-named={!!sat.name}>
          {sat.name || '(未命名卫星)'}
        </span>
        <span className="ed-satellite-type" style={{ color: typeColor }}>
          {sat.type === '人工构造体' ? sat.structure || '太空港' : bodyTypeLabel(sat.type, sat.cityType)}
        </span>
      </button>
      {expanded && (
        <div className="ed-satellite-body">
          <div className="ed-satellite-stats">
            {stats.map(([label, value]) => <StatCell key={label} label={label} value={value} compact />)}
          </div>
          {sat.species.length > 0 && (
            <div className="ed-satellite-species">
              {sat.species.map(sp => (
                <span key={sp} className="ed-satellite-chip">{sp}</span>
              ))}
            </div>
          )}
          {sat.affiliation && <div className="ed-satellite-owner">{affiliationLabel(sat.affiliation)}</div>}
          {sat.description && <div className="ed-satellite-description">{sat.description}</div>}
          {sat.cities.map((c, ci) => <CityItem key={ci} city={c} compact />)}
        </div>
      )}
    </div>
  )
}

function CityItem({ city, compact }: { city: City; compact?: boolean }) {
  const name = <>
    <span className="ed-city-bullet" />
    <span>{city.name || '(未命名)'}</span>
    {city.population && <span className="ed-city-count">{city.population}</span>}
  </>
  const owner = city.affiliation && <span className="ed-city-owner">{affiliationLabel(city.affiliation)}</span>
  if (!city.description) return <div className="ed-city" data-compact={compact}>{name}{owner}</div>
  return <details className="ed-city-detail">
    <summary className="ed-city" data-compact={compact}>{name}</summary>
    {owner}
    <p>{city.description}</p>
  </details>
}

function StatBadge({ label, value }: { label: string; value: number }) {
  return <div className="ed-stat">
    <div className="ed-stat-value">{value}</div>
    <div className="ed-stat-label">{label}</div>
  </div>
}

function StatCell({ label, value, compact }: { label: string; value: string; compact?: boolean }) {
  return (
    <HoverCell compact={compact}>
      <div className="ed-attr-key" data-compact={compact}>{label}</div>
      <div className="ed-attr-value" data-compact={compact}>{value}</div>
    </HoverCell>
  )
}
