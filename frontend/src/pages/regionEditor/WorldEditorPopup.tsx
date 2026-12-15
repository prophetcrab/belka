import './worldEditorPopup.css'
import EditorDialog from './EditorDialog'
import { useState } from 'react'
import type { World, WorldStar, Planet, Satellite, City } from '../../types/map'
import WorldPreviewPopup from './WorldPreviewPopup'
import { STAR_COLORS } from '../../styles/worldPalette'
import { emptyPlanet, emptySatellite, emptyWorld } from './worldDraft'
import { STAR_TYPES, STAR_LABELS, PLANET_TYPES, SPECIES_LIST, CITY_TYPES } from '../../data/worldOptions'

interface Props { world: World; onSave: (w: World) => Promise<void>; onClose: () => void }

export default function WorldEditorPopup({ world, onSave, onClose }: Props) {
  const [name, setName] = useState(world.name || '')
  const [stars, setStars] = useState<WorldStar[]>(world.stars?.length ? world.stars : emptyWorld().stars)
  const [planets, setPlanets] = useState<Planet[]>(world.planets || [])
  const [affiliation, setAffiliation] = useState(world.affiliation || '')
  const [description, setDescription] = useState(world.description || '')

  const [showPreview, setShowPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave({ ...world, name, stars, planets, affiliation, description })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <EditorDialog variant="world" onClose={onClose}>
        <div className="ed-dialog-title-row">
          <div className="ed-dialog-title">编辑世界</div>
          <button
            onClick={() => setShowPreview(true)}
            className="ed-preview-button">生成预览图</button>
        </div>

        {/* 基本信息卡片 */}
        <div className="ed-world-summary">
          <div><Label>恒星系名称</Label><input value={name} onChange={e => setName(e.target.value)} placeholder="恒星系名称" className="world-input" /></div>
          <div><Label>势力归属</Label><input value={affiliation} onChange={e => setAffiliation(e.target.value)} placeholder="所属势力" className="world-input" /></div>
          <div><Label>世界简介</Label><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="描述..." rows={3} className="world-input" /></div>
        </div>

        {/* 恒星 */}
        <div>
          <SectionHeader label="恒星" />
          <div className="ed-object-list">
            {stars.map((s, i) => (
              <div key={i} className="ed-star-card">
                <button onClick={() => { if (stars.length > 1) setStars(stars.filter((_, j) => j !== i)) }} className="ed-remove-star" data-removable={stars.length > 1}>✕</button>
                <div className="ed-star-fields">
                  <div className="ed-star-info">
                    <input value={s.name} onChange={e => { const ns = [...stars]; ns[i] = { ...ns[i], name: e.target.value }; setStars(ns) }} placeholder="恒星名称" className="world-input" />
                    <select value={s.type} onChange={e => { const ns = [...stars]; ns[i] = { ...ns[i], type: e.target.value, color: STAR_COLORS[e.target.value] || s.color }; setStars(ns) }} className="world-input">
                      {STAR_TYPES.map(t => <option key={t} value={t}>{STAR_LABELS[t]}</option>)}
                    </select>
                  </div>
                  <div className="ed-grow">
                    <ColorRow color={s.color} onChange={c => { const ns = [...stars]; ns[i] = { ...ns[i], color: c }; setStars(ns) }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          {stars.length < 4 && (
            <button onClick={() => setStars([...stars, { name: '', type: 'G', color: '#ffcc44' }])}
              className="ed-add-object">+ 添加恒星</button>
          )}
        </div>

        {/* 行星 */}
        <div>
          <SectionHeader label="行星" />
          <div className="ed-object-list">
            {planets.map((p, pi) => (
              <PlanetCard key={pi} planet={p} onChange={v => setPlanets(planets.map((x, j) => j === pi ? v : x))} onDelete={() => setPlanets(planets.filter((_, j) => j !== pi))} />
            ))}
          </div>
          <button onClick={() => setPlanets([...planets, emptyPlanet()])}
            className="ed-add-object">+ 添加行星</button>
        </div>

        <div className="ed-dialog-actions">
          <button onClick={onClose} className="ed-cancel">取消</button>
          <button onClick={handleSave} disabled={saving} className="ed-save">保存</button>
        </div>
      </EditorDialog>
      {showPreview && <WorldPreviewPopup world={{ ...world, name, stars, planets, affiliation, description }} onClose={() => setShowPreview(false)} />}
    </>
  )
}

function ColorRow({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  const presets = STAR_TYPES.map(t => ({ type: t, color: STAR_COLORS[t], label: STAR_LABELS[t] }))
  return (
    <div className="ed-swatches">
      {presets.map(p => (
        <span key={p.type} onClick={() => onChange(p.color)} title={p.label}
          className="ed-swatch" data-selected={color === p.color} style={{ background: p.color }} />
      ))}
      <input type="color" value={color} onChange={e => onChange(e.target.value)}
        className="ed-custom-color" />
    </div>
  )
}

// ── 行星卡片 ──
function PlanetCard({ planet, onChange, onDelete }: { planet: Planet; onChange: (p: Planet) => void; onDelete: () => void }) {
  const [exp, setExp] = useState(false)
  const p = planet
  return (
    <div className="ed-planet-card">
      <div onClick={() => setExp(!exp)} className="ed-planet-heading">
        <span className="ed-planet-toggle" data-expanded={exp}>▼</span>
        <span className="ed-planet-name" data-named={!!p.name}>{p.name || '(未命名行星)'}</span>
        <span className="ed-type">{p.type}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="ed-remove-object">✕</button>
      </div>
      {exp && (
        <div className="ed-planet-fields">
          <div className="ed-row">
            <F label="名称" flex={3}><input value={p.name} onChange={e => onChange({ ...p, name: e.target.value })} className="world-input" /></F>
            <F label="类型" flex={2}><select value={p.type} onChange={e => onChange({ ...p, type: e.target.value })} className="world-input">{PLANET_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          <div className="ed-row">
            <F label="直径" flex={1}><input value={p.diameter} onChange={e => onChange({ ...p, diameter: e.target.value })} className="world-input" /></F>
            <F label="人口" flex={1}><input value={p.population} onChange={e => onChange({ ...p, population: e.target.value })} className="world-input" /></F>
          </div>
          <F label="温度范围（°C）">
            <div className="ed-temp-range">
              <input value={p.tempRange ? p.tempRange.split('~')[0]?.trim() || '' : ''} onChange={e => onChange({ ...p, tempRange: e.target.value + ' ~ ' + (p.tempRange ? p.tempRange.split('~')[1]?.trim() || '' : '') })} placeholder="最低" className="world-input" />
              <span className="ed-range-separator">~</span>
              <input value={p.tempRange ? p.tempRange.split('~')[1]?.trim() || '' : ''} onChange={e => onChange({ ...p, tempRange: (p.tempRange ? p.tempRange.split('~')[0]?.trim() || '' : '') + ' ~ ' + e.target.value })} placeholder="最高" className="world-input" />
            </div>
          </F>
          <div className="ed-row">
            <F label="魔力浓度（mu）" flex={1}><input value={p.magicDensity} onChange={e => onChange({ ...p, magicDensity: e.target.value })} className="world-input" /></F>
            <F label="魔力属性" flex={1}><input value={p.magicAttribute} onChange={e => onChange({ ...p, magicAttribute: e.target.value })} className="world-input" /></F>
          </div>
          <div className="ed-row">
            <F label="宜居性" flex={1}><select value={p.habitability} onChange={e => onChange({ ...p, habitability: e.target.value, species: e.target.value === '宜居' ? (p.species || []) : [] })} className="world-input"><option value="">—</option><option value="宜居">宜居</option><option value="非宜居">非宜居</option></select></F>
            <F label="城市类型" flex={1}><select value={p.cityType} onChange={e => onChange({ ...p, cityType: e.target.value })} className="world-input"><option value="">—</option>{CITY_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          {p.habitability === '宜居' && (
          <F label="适应物种">
            <div className="ed-species-list">
              {SPECIES_LIST.map(sp => {
                const sel = (p.species || []).includes(sp)
                return (
                  <span key={sp} onClick={() => onChange({ ...p, species: sel ? (p.species || []).filter(x => x !== sp) : [...(p.species || []), sp] })}
                    className="ed-species" data-selected={sel}>{sp}</span>
                )
              })}
            </div>
          </F>
          )}
          <F label="势力"><input value={p.affiliation} onChange={e => onChange({ ...p, affiliation: e.target.value })} className="world-input" /></F>
          <F label="简介"><textarea value={p.description} onChange={e => onChange({ ...p, description: e.target.value })} rows={3} className="world-input" /></F>

          {/* 城市 */}
          <SubLabel>城市</SubLabel>
          {(p.cities || []).map((c, ci) => (
            <CityRow key={ci} city={c} onChange={v => { const cs = [...(p.cities || [])]; cs[ci] = v; onChange({ ...p, cities: cs }) }} onDelete={() => onChange({ ...p, cities: (p.cities || []).filter((_, j) => j !== ci) })} />
          ))}
          <button onClick={() => onChange({ ...p, cities: [...(p.cities || []), { name: '', population: '', affiliation: '', description: '' }] })}
            className="ed-add-city">+ 城市</button>

          {/* 卫星 */}
          <SubLabel>卫星</SubLabel>
          {(p.satellites || []).map((sat, si) => (
            <SatCard key={si} sat={sat} onChange={v => onChange({ ...p, satellites: (p.satellites || []).map((x, j) => j === si ? v : x) })} onDelete={() => onChange({ ...p, satellites: (p.satellites || []).filter((_, j) => j !== si) })} />
          ))}
          <button onClick={() => onChange({ ...p, satellites: [...(p.satellites || []), emptySatellite()] })}
            className="ed-add-satellite">+ 卫星</button>
        </div>
      )}
    </div>
  )
}

// ── 卫星卡片 ──
function SatCard({ sat, onChange, onDelete }: { sat: Satellite; onChange: (s: Satellite) => void; onDelete: () => void }) {
  const [exp, setExp] = useState(false)
  const s = sat
  return (
    <div className="ed-satellite-card">
      <div onClick={() => setExp(!exp)} className="ed-satellite-heading">
        <span className="ed-satellite-toggle" data-expanded={exp}>▼</span>
        <span className="ed-satellite-name" data-named={!!s.name}>{s.name || '(未命名)'}</span>
        <span className="ed-type">{s.type}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="ed-remove-child">✕</button>
      </div>
      {exp && (
        <div className="ed-satellite-fields">
          <div className="ed-row">
            <F label="名称" flex={3}><input value={s.name} onChange={e => onChange({ ...s, name: e.target.value })} className="world-input" /></F>
            <F label="类型" flex={2}><select value={s.type} onChange={e => onChange({ ...s, type: e.target.value })} className="world-input">{PLANET_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          <div className="ed-row">
            <F label="直径" flex={1}><input value={s.diameter} onChange={e => onChange({ ...s, diameter: e.target.value })} className="world-input" /></F>
            <F label="人口" flex={1}><input value={s.population} onChange={e => onChange({ ...s, population: e.target.value })} className="world-input" /></F>
          </div>
          <F label="温度范围（°C）">
            <div className="ed-temp-range">
              <input value={s.tempRange ? s.tempRange.split('~')[0]?.trim() || '' : ''} onChange={e => onChange({ ...s, tempRange: e.target.value + ' ~ ' + (s.tempRange ? s.tempRange.split('~')[1]?.trim() || '' : '') })} placeholder="最低" className="world-input" />
              <span className="ed-range-separator">~</span>
              <input value={s.tempRange ? s.tempRange.split('~')[1]?.trim() || '' : ''} onChange={e => onChange({ ...s, tempRange: (s.tempRange ? s.tempRange.split('~')[0]?.trim() || '' : '') + ' ~ ' + e.target.value })} placeholder="最高" className="world-input" />
            </div>
          </F>
          <div className="ed-row">
            <F label="魔力浓度（mu）" flex={1}><input value={s.magicDensity} onChange={e => onChange({ ...s, magicDensity: e.target.value })} className="world-input" /></F>
            <F label="魔力属性" flex={1}><input value={s.magicAttribute} onChange={e => onChange({ ...s, magicAttribute: e.target.value })} className="world-input" /></F>
          </div>
          <div className="ed-row">
            <F label="宜居性" flex={1}><select value={s.habitability} onChange={e => onChange({ ...s, habitability: e.target.value, species: e.target.value === '宜居' ? (s.species || []) : [] })} className="world-input"><option value="">—</option><option value="宜居">宜居</option><option value="非宜居">非宜居</option></select></F>
            <F label="城市类型" flex={1}><select value={s.cityType} onChange={e => onChange({ ...s, cityType: e.target.value })} className="world-input"><option value="">—</option>{CITY_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          {s.habitability === '宜居' && (
          <F label="适应物种">
            <div className="ed-species-list">
              {SPECIES_LIST.map(sp => {
                const sel = (s.species || []).includes(sp)
                return (
                  <span key={sp} onClick={() => onChange({ ...s, species: sel ? (s.species || []).filter(x => x !== sp) : [...(s.species || []), sp] })}
                    className="ed-species" data-selected={sel}>{sp}</span>
                )
              })}
            </div>
          </F>
          )}
          <F label="势力"><input value={s.affiliation} onChange={e => onChange({ ...s, affiliation: e.target.value })} className="world-input" /></F>
          <F label="简介"><textarea value={s.description} onChange={e => onChange({ ...s, description: e.target.value })} rows={3} className="world-input" /></F>
          <SubLabel>城市</SubLabel>
          {(s.cities || []).map((c, ci) => (
            <CityRow key={ci} city={c} onChange={v => { const cs = [...(s.cities || [])]; cs[ci] = v; onChange({ ...s, cities: cs }) }} onDelete={() => onChange({ ...s, cities: (s.cities || []).filter((_, j) => j !== ci) })} />
          ))}
          <button onClick={() => onChange({ ...s, cities: [...(s.cities || []), { name: '', population: '', affiliation: '', description: '' }] })}
            className="ed-add-small-city">+ 城市</button>
        </div>
      )}
    </div>
  )
}

// ── 城市行 ──
function CityRow({ city, onChange, onDelete }: { city: City; onChange: (c: City) => void; onDelete: () => void }) {
  const [exp, setExp] = useState(false)
  return (
    <div className="ed-city-card">
      <div onClick={() => setExp(!exp)} className="ed-city-heading">
        <span className="ed-city-toggle" data-expanded={exp}>▼</span>
        <input value={city.name} onChange={e => { e.stopPropagation(); onChange({ ...city, name: e.target.value }) }} placeholder="名称" className="world-input ed-city-name" onClick={e => e.stopPropagation()} />
        <input value={city.population} onChange={e => { e.stopPropagation(); onChange({ ...city, population: e.target.value }) }} placeholder="人口" className="world-input ed-city-population" onClick={e => e.stopPropagation()} />
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="ed-remove-child">✕</button>
      </div>
      {exp && (
        <div className="ed-city-fields">
          <F label="势力归属"><input value={city.affiliation} onChange={e => onChange({ ...city, affiliation: e.target.value })} className="world-input" /></F>
          <F label="简介"><textarea value={city.description} onChange={e => onChange({ ...city, description: e.target.value })} rows={2} className="world-input" /></F>
        </div>
      )}
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) { return <div className="ed-input-label">{children}</div> }
function SectionHeader({ label }: { label: string }) { return <div className="ed-section-heading">{label}</div> }
function SubLabel({ children }: { children: React.ReactNode }) { return <div className="ed-sub-label">{children}</div> }
function F({ label, children, flex }: { label: string; children: React.ReactNode; flex?: number }) { return <div className="ed-field" style={{ flex }}><span className="ed-field-label">{label}</span>{children}</div> }
