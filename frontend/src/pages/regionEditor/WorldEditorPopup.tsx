import React, { useState } from 'react'
import type { World, WorldStar, Planet, Satellite, City } from './types'
import WorldPreviewPopup from './WorldPreviewPopup'

interface Props { world: World; onSave: (w: World) => void; onClose: () => void }

const STAR_TYPES = ['O', 'B', 'A', 'F', 'G', 'K', 'M', 'WD', 'NS', 'BH']
const STAR_COLORS: Record<string, string> = { O: '#9bb0ff', B: '#aabfff', A: '#cad8ff', F: '#f8f7ff', G: '#ffe9a7', K: '#ffc46e', M: '#ff8a5c', WD: '#e8e8ff', NS: '#88ccff', BH: '#1a1a2e' }
const STAR_LABELS: Record<string, string> = { O: 'O型', B: 'B型', A: 'A型', F: 'F型', G: 'G型', K: 'K型', M: 'M型', WD: '白矮星', NS: '中子星', BH: '黑洞' }
const PLANET_TYPES = ['大陆', '岩石', '沙漠', '气态', '熔岩', '冰', '海洋', '森林', '都市', '人工构造体']
const SPECIES_LIST = ['贝尔卡人', '娜迦人', '芬里尔冬巫', '格罗安人', '拉古尔人', '索洛克人', '厄里斯灵使', '云霄人', '提丰人类']
const CITY_TYPES = ['分散', '集中', '要塞', '都市世界']

const inS: React.CSSProperties = { padding: '6px 10px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.3)', color: 'rgba(220,240,255,0.8)', fontSize: 16, outline: 'none', width: '100%', boxSizing: 'border-box' }

export default function WorldEditorPopup({ world, onSave, onClose }: Props) {
  const [name, setName] = useState(world.name || '')
  const [stars, setStars] = useState<WorldStar[]>(world.stars?.length ? world.stars : [{ name: '', type: 'G', color: '#ffcc44' }])
  const [planets, setPlanets] = useState<Planet[]>(world.planets || [])
  const [affiliation, setAffiliation] = useState(world.affiliation || '')
  const [description, setDescription] = useState(world.description || '')

  const [hovered, setHovered] = useState(false)
  const [btnHovered, setBtnHovered] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const handleSave = () => { onSave({ ...world, name, stars, planets, affiliation, description }); onClose() }

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{
          transformStyle: 'preserve-3d',
        }}>
          {/* 外发光 */}
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 18,
            background: hovered ? 'rgba(6,182,212,0.22)' : 'rgba(6,182,212,0.1)',
            filter: 'blur(12px)',
            pointerEvents: 'none',
            transition: 'background 0.4s ease',
          }} />
          {/* 第1层：外层玻璃 */}
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
            width: 620, maxHeight: '88vh',
            borderRadius: 16, position: 'relative',
            border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
            background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
            backdropFilter: 'blur(8px)',
            boxShadow: hovered
              ? '0 0 80px -20px rgba(6,182,212,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.2)'
              : '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.12)',
            transition: 'all 0.4s ease',
          }}>
            {/* 顶部反光 */}
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)',
              pointerEvents: 'none',
            }} />
            {/* 第2层：高亮描边 1 */}
            <div style={{
              position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4,
              border: '1.5px solid rgba(6,182,212,0.8)',
              boxShadow: '0 0 20px -4px rgba(6,182,212,0.6), 0 0 40px -10px rgba(6,182,212,0.3), inset 0 0 24px -10px rgba(6,182,212,0.4)',
            }} />
            {/* 第2层：高亮描边 2 */}
            <div style={{
              position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4,
              border: '1px solid rgba(6,182,212,0.45)',
              boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
            }} />
            {/* 第3层：内容面板 */}
            <div style={{
              position: 'relative', zIndex: 3,
              margin: 10, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)',
              border: '1px solid rgba(6,182,212,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
              padding: 20, display: 'flex', flexDirection: 'column', gap: 14,
              maxHeight: 'calc(88vh - 20px)', overflow: 'auto',
            }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 20, color: 'rgba(6, 182, 212, 0.88)', letterSpacing: '0.1em', fontWeight: 600 }}>编辑世界</div>
          <button
            onClick={() => setShowPreview(true)}
            onMouseEnter={() => setBtnHovered(true)}
            onMouseLeave={() => setBtnHovered(false)}
            style={{
            padding: '4px 12px', borderRadius: 5, cursor: 'pointer',
            border: btnHovered ? '1px solid rgba(6,182,212,0.6)' : '1px solid rgba(6,182,212,0.3)',
            background: btnHovered ? 'rgba(6,182,212,0.16)' : 'rgba(6,182,212,0.08)',
            color: btnHovered ? 'rgba(6,182,212,0.9)' : 'rgba(6,182,212,0.6)',
            fontSize: 13, letterSpacing: '0.05em',
            boxShadow: btnHovered ? '0 0 12px rgba(6,182,212,0.2)' : 'none',
            transition: 'all 0.3s ease',
          }}>生成预览图</button>
        </div>

        {/* 基本信息卡片 */}
        <div style={{ padding: 14, borderRadius: 8, border: '1px solid rgba(6,182,212,0.1)', background: 'rgba(6,182,212,0.03)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div><Label>恒星系名称</Label><input value={name} onChange={e => setName(e.target.value)} placeholder="恒星系名称" style={inS} /></div>
          <div><Label>势力归属</Label><input value={affiliation} onChange={e => setAffiliation(e.target.value)} placeholder="所属势力" style={inS} /></div>
          <div><Label>世界简介</Label><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="描述..." rows={3} style={{ ...inS, resize: 'vertical' }} /></div>
        </div>

        {/* 恒星 */}
        <div>
          <SectionHeader label="恒星" color="rgba(6,182,212,0.5)" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            {stars.map((s, i) => (
              <div key={i} style={{ padding: 12, borderRadius: 8, border: '1px solid rgba(6,182,212,0.12)', background: 'rgba(6,182,212,0.03)', position: 'relative' }}>
                <button onClick={() => { if (stars.length > 1) setStars(stars.filter((_, j) => j !== i)) }} style={{ position: 'absolute', bottom: 8, right: 10, color: stars.length > 1 ? 'rgba(248,113,113,0.6)' : 'rgba(248,113,113,0.15)', background: 'none', border: 'none', cursor: stars.length > 1 ? 'pointer' : 'default', fontSize: 14 }}>✕</button>
                <div style={{ display: 'flex', gap: 14 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <input value={s.name} onChange={e => { const ns = [...stars]; ns[i] = { ...ns[i], name: e.target.value }; setStars(ns) }} placeholder="恒星名称" style={inS} />
                    <select value={s.type} onChange={e => { const ns = [...stars]; ns[i] = { ...ns[i], type: e.target.value, color: STAR_COLORS[e.target.value] || s.color }; setStars(ns) }} style={{ ...inS, cursor: 'pointer' }}>
                      {STAR_TYPES.map(t => <option key={t} value={t}>{STAR_LABELS[t]}</option>)}
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <ColorRow color={s.color} onChange={c => { const ns = [...stars]; ns[i] = { ...ns[i], color: c }; setStars(ns) }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          {stars.length < 4 && (
            <button onClick={() => setStars([...stars, { name: '', type: 'G', color: '#ffcc44' }])}
              style={{ marginTop: 6, fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', background: 'none', border: '1px dashed rgba(6,182,212,0.2)', borderRadius: 4, padding: '5px 14px', cursor: 'pointer', letterSpacing: '0.04em' }}>+ 添加恒星</button>
          )}
        </div>

        {/* 行星 */}
        <div>
          <SectionHeader label="行星" color="rgba(6,182,212,0.5)" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            {planets.map((p, pi) => (
              <PlanetCard key={pi} planet={p} onChange={v => setPlanets(planets.map((x, j) => j === pi ? v : x))} onDelete={() => setPlanets(planets.filter((_, j) => j !== pi))} />
            ))}
          </div>
          <button onClick={() => setPlanets([...planets, emptyPlanet()])}
            style={{ marginTop: 6, fontSize: 13, color: 'rgba(6, 182, 212, 0.76)', background: 'none', border: '1px dashed rgba(6,182,212,0.2)', borderRadius: 4, padding: '5px 14px', cursor: 'pointer', letterSpacing: '0.04em' }}>+ 添加行星</button>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 4 }}>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255, 255, 255, 0.66)', fontSize: 14 }}>取消</button>
          <button onClick={handleSave} style={{ padding: '8px 24px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(6,182,212,0.3)', background: 'rgba(6,182,212,0.12)', color: 'rgba(6,182,212,0.8)', fontSize: 14, fontWeight: 500 }}>保存</button>
        </div>
            </div>
          </div>
        </div>
      </div>
      {showPreview && <WorldPreviewPopup world={{ name, stars, planets, affiliation, description } as World} onClose={() => setShowPreview(false)} />}
    </div>
  )
}

function ColorRow({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  const presets = STAR_TYPES.map(t => ({ type: t, color: STAR_COLORS[t], label: STAR_LABELS[t] }))
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 28px)', gap: 6, justifyContent: 'space-between', alignContent: 'space-between', height: '100%' }}>
      {presets.map(p => (
        <span key={p.type} onClick={() => onChange(p.color)} title={p.label}
          style={{ width: 28, height: 28, borderRadius: 4, background: p.color, cursor: 'pointer', border: color === p.color ? '2px solid #fff' : '2px solid rgba(255,255,255,0.15)', boxShadow: color === p.color ? '0 0 10px rgba(6,182,212,0.6), 0 0 4px #fff' : 'none', transition: 'all 0.15s' }} />
      ))}
      <input type="color" value={color} onChange={e => onChange(e.target.value)}
        style={{ width: 28, height: 28, borderRadius: 4, border: '2px solid rgba(255,255,255,0.2)', cursor: 'pointer', padding: 0, background: 'transparent' }} />
    </div>
  )
}

// ── 行星卡片 ──
function PlanetCard({ planet, onChange, onDelete }: { planet: Planet; onChange: (p: Planet) => void; onDelete: () => void }) {
  const [exp, setExp] = useState(false)
  const p = planet
  return (
    <div style={{ border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, overflow: 'hidden', background: 'rgba(255,255,255,0.015)' }}>
      <div onClick={() => setExp(!exp)} style={{ padding: '8px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, userSelect: 'none' }}>
        <span style={{ fontSize: 11, color: 'rgba(6, 182, 212, 0.76)', transition: 'transform 0.2s', transform: exp ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▼</span>
        <span style={{ flex: 1, fontSize: 14, color: p.name ? 'rgba(200,240,255,0.6)' : 'rgba(255,255,255,0.2)', letterSpacing: '0.03em' }}>{p.name || '(未命名行星)'}</span>
        <span style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.55)' }}>{p.type}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} style={{ color: 'rgba(248, 113, 113, 0.66)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>✕</button>
      </div>
      {exp && (
        <div style={{ padding: '4px 10px 12px 28px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="名称" flex={3}><input value={p.name} onChange={e => onChange({ ...p, name: e.target.value })} style={inS} /></F>
            <F label="类型" flex={2}><select value={p.type} onChange={e => onChange({ ...p, type: e.target.value })} style={{ ...inS, cursor: 'pointer' }}>{PLANET_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="直径" flex={1}><input value={p.diameter} onChange={e => onChange({ ...p, diameter: e.target.value })} style={inS} /></F>
            <F label="人口" flex={1}><input value={p.population} onChange={e => onChange({ ...p, population: e.target.value })} style={inS} /></F>
          </div>
          <F label="温度范围（°C）">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={p.tempRange ? p.tempRange.split('~')[0]?.trim() || '' : ''} onChange={e => onChange({ ...p, tempRange: e.target.value + ' ~ ' + (p.tempRange ? p.tempRange.split('~')[1]?.trim() || '' : '') })} placeholder="最低" style={inS} />
              <span style={{ color: 'rgba(255, 255, 255, 0.55)', flexShrink: 0 }}>~</span>
              <input value={p.tempRange ? p.tempRange.split('~')[1]?.trim() || '' : ''} onChange={e => onChange({ ...p, tempRange: (p.tempRange ? p.tempRange.split('~')[0]?.trim() || '' : '') + ' ~ ' + e.target.value })} placeholder="最高" style={inS} />
            </div>
          </F>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="魔力浓度（mu）" flex={1}><input value={p.magicDensity} onChange={e => onChange({ ...p, magicDensity: e.target.value })} style={inS} /></F>
            <F label="魔力属性" flex={1}><input value={p.magicAttribute} onChange={e => onChange({ ...p, magicAttribute: e.target.value })} style={inS} /></F>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="宜居性" flex={1}><select value={p.habitability} onChange={e => onChange({ ...p, habitability: e.target.value, species: e.target.value === '宜居' ? (p.species || []) : [] })} style={{ ...inS, cursor: 'pointer' }}><option value="">—</option><option value="宜居">宜居</option><option value="非宜居">非宜居</option></select></F>
            <F label="城市类型" flex={1}><select value={p.cityType} onChange={e => onChange({ ...p, cityType: e.target.value })} style={{ ...inS, cursor: 'pointer' }}><option value="">—</option>{CITY_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          {p.habitability === '宜居' && (
          <F label="适应物种">
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {SPECIES_LIST.map(sp => {
                const sel = (p.species || []).includes(sp)
                return (
                  <span key={sp} onClick={() => onChange({ ...p, species: sel ? (p.species || []).filter(x => x !== sp) : [...(p.species || []), sp] })}
                    style={{ padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 13, border: sel ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(255,255,255,0.08)', background: sel ? 'rgba(6,182,212,0.12)' : 'rgba(255,255,255,0.02)', color: sel ? 'rgba(180,220,240,0.8)' : 'rgba(255,255,255,0.3)', transition: 'all 0.15s', userSelect: 'none' }}>{sp}</span>
                )
              })}
            </div>
          </F>
          )}
          <F label="势力"><input value={p.affiliation} onChange={e => onChange({ ...p, affiliation: e.target.value })} style={inS} /></F>
          <F label="简介"><textarea value={p.description} onChange={e => onChange({ ...p, description: e.target.value })} rows={3} style={{ ...inS, resize: 'vertical' }} /></F>

          {/* 城市 */}
          <SubLabel color="rgba(6,182,212,0.5)">城市</SubLabel>
          {(p.cities || []).map((c, ci) => (
            <CityRow key={ci} city={c} onChange={v => { const cs = [...(p.cities || [])]; cs[ci] = v; onChange({ ...p, cities: cs }) }} onDelete={() => onChange({ ...p, cities: (p.cities || []).filter((_, j) => j !== ci) })} />
          ))}
          <button onClick={() => onChange({ ...p, cities: [...(p.cities || []), { name: '', population: '', affiliation: '', description: '' }] })}
            style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.76)', background: 'none', border: '1px dashed rgba(6,182,212,0.15)', borderRadius: 3, padding: '3px 10px', cursor: 'pointer' }}>+ 城市</button>

          {/* 卫星 */}
          <SubLabel color="rgba(6,182,212,0.5)">卫星</SubLabel>
          {(p.satellites || []).map((sat, si) => (
            <SatCard key={si} sat={sat} onChange={v => onChange({ ...p, satellites: (p.satellites || []).map((x, j) => j === si ? v : x) })} onDelete={() => onChange({ ...p, satellites: (p.satellites || []).filter((_, j) => j !== si) })} />
          ))}
          <button onClick={() => onChange({ ...p, satellites: [...(p.satellites || []), emptySatellite()] })}
            style={{ marginTop: 4, fontSize: 12, color: 'rgba(6, 182, 212, 0.76)', background: 'none', border: '1px dashed rgba(6,182,212,0.15)', borderRadius: 3, padding: '3px 10px', cursor: 'pointer' }}>+ 卫星</button>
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
    <div style={{ border: '1px solid rgba(6,182,212,0.12)', borderRadius: 6, overflow: 'hidden', background: 'rgba(6,182,212,0.03)', marginBottom: 3 }}>
      <div onClick={() => setExp(!exp)} style={{ padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, userSelect: 'none' }}>
        <span style={{ fontSize: 10, color: 'rgba(6, 182, 212, 0.76)', transition: 'transform 0.2s', transform: exp ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▼</span>
        <span style={{ flex: 1, fontSize: 13, color: s.name ? 'rgba(180,220,240,0.5)' : 'rgba(255,255,255,0.18)' }}>{s.name || '(未命名)'}</span>
        <span style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.55)' }}>{s.type}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} style={{ color: 'rgba(248, 113, 113, 0.66)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>✕</button>
      </div>
      {exp && (
        <div style={{ padding: '4px 8px 10px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="名称" flex={3}><input value={s.name} onChange={e => onChange({ ...s, name: e.target.value })} style={inS} /></F>
            <F label="类型" flex={2}><select value={s.type} onChange={e => onChange({ ...s, type: e.target.value })} style={{ ...inS, cursor: 'pointer' }}>{PLANET_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="直径" flex={1}><input value={s.diameter} onChange={e => onChange({ ...s, diameter: e.target.value })} style={inS} /></F>
            <F label="人口" flex={1}><input value={s.population} onChange={e => onChange({ ...s, population: e.target.value })} style={inS} /></F>
          </div>
          <F label="温度范围（°C）">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={s.tempRange ? s.tempRange.split('~')[0]?.trim() || '' : ''} onChange={e => onChange({ ...s, tempRange: e.target.value + ' ~ ' + (s.tempRange ? s.tempRange.split('~')[1]?.trim() || '' : '') })} placeholder="最低" style={inS} />
              <span style={{ color: 'rgba(255, 255, 255, 0.55)', flexShrink: 0 }}>~</span>
              <input value={s.tempRange ? s.tempRange.split('~')[1]?.trim() || '' : ''} onChange={e => onChange({ ...s, tempRange: (s.tempRange ? s.tempRange.split('~')[0]?.trim() || '' : '') + ' ~ ' + e.target.value })} placeholder="最高" style={inS} />
            </div>
          </F>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="魔力浓度（mu）" flex={1}><input value={s.magicDensity} onChange={e => onChange({ ...s, magicDensity: e.target.value })} style={inS} /></F>
            <F label="魔力属性" flex={1}><input value={s.magicAttribute} onChange={e => onChange({ ...s, magicAttribute: e.target.value })} style={inS} /></F>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <F label="宜居性" flex={1}><select value={s.habitability} onChange={e => onChange({ ...s, habitability: e.target.value, species: e.target.value === '宜居' ? (s.species || []) : [] })} style={{ ...inS, cursor: 'pointer' }}><option value="">—</option><option value="宜居">宜居</option><option value="非宜居">非宜居</option></select></F>
            <F label="城市类型" flex={1}><select value={s.cityType} onChange={e => onChange({ ...s, cityType: e.target.value })} style={{ ...inS, cursor: 'pointer' }}><option value="">—</option>{CITY_TYPES.map(t => <option key={t}>{t}</option>)}</select></F>
          </div>
          {s.habitability === '宜居' && (
          <F label="适应物种">
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {SPECIES_LIST.map(sp => {
                const sel = (s.species || []).includes(sp)
                return (
                  <span key={sp} onClick={() => onChange({ ...s, species: sel ? (s.species || []).filter(x => x !== sp) : [...(s.species || []), sp] })}
                    style={{ padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 13, border: sel ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(255,255,255,0.08)', background: sel ? 'rgba(6,182,212,0.12)' : 'rgba(255,255,255,0.02)', color: sel ? 'rgba(180,220,240,0.8)' : 'rgba(255,255,255,0.3)', transition: 'all 0.15s', userSelect: 'none' }}>{sp}</span>
                )
              })}
            </div>
          </F>
          )}
          <F label="势力"><input value={s.affiliation} onChange={e => onChange({ ...s, affiliation: e.target.value })} style={inS} /></F>
          <F label="简介"><textarea value={s.description} onChange={e => onChange({ ...s, description: e.target.value })} rows={3} style={{ ...inS, resize: 'vertical' }} /></F>
          <SubLabel color="rgba(6,182,212,0.5)">城市</SubLabel>
          {(s.cities || []).map((c, ci) => (
            <CityRow key={ci} city={c} onChange={v => { const cs = [...(s.cities || [])]; cs[ci] = v; onChange({ ...s, cities: cs }) }} onDelete={() => onChange({ ...s, cities: (s.cities || []).filter((_, j) => j !== ci) })} />
          ))}
          <button onClick={() => onChange({ ...s, cities: [...(s.cities || []), { name: '', population: '', affiliation: '', description: '' }] })}
            style={{ fontSize: 11, color: 'rgba(6, 182, 212, 0.76)', background: 'none', border: '1px dashed rgba(6,182,212,0.12)', borderRadius: 3, padding: '2px 8px', cursor: 'pointer' }}>+ 城市</button>
        </div>
      )}
    </div>
  )
}

// ── 城市行 ──
function CityRow({ city, onChange, onDelete }: { city: City; onChange: (c: City) => void; onDelete: () => void }) {
  const [exp, setExp] = useState(false)
  return (
    <div style={{ borderRadius: 5, border: '1px solid rgba(6,182,212,0.08)', background: 'rgba(6,182,212,0.015)', marginBottom: 3, overflow: 'hidden' }}>
      <div onClick={() => setExp(!exp)} style={{ padding: '5px 8px', cursor: 'pointer', display: 'flex', gap: 6, alignItems: 'center', userSelect: 'none' }}>
        <span style={{ fontSize: 9, color: 'rgba(6, 182, 212, 0.66)', transition: 'transform 0.2s', transform: exp ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▼</span>
        <input value={city.name} onChange={e => { e.stopPropagation(); onChange({ ...city, name: e.target.value }) }} placeholder="名称" style={{ ...inS, flex: 3, fontSize: 12 }} onClick={e => e.stopPropagation()} />
        <input value={city.population} onChange={e => { e.stopPropagation(); onChange({ ...city, population: e.target.value }) }} placeholder="人口" style={{ ...inS, flex: 2, fontSize: 12 }} onClick={e => e.stopPropagation()} />
        <button onClick={e => { e.stopPropagation(); onDelete() }} style={{ color: 'rgba(248, 113, 113, 0.66)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>✕</button>
      </div>
      {exp && (
        <div style={{ padding: '4px 8px 8px 24px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <F label="势力归属"><input value={city.affiliation} onChange={e => onChange({ ...city, affiliation: e.target.value })} style={inS} /></F>
          <F label="简介"><textarea value={city.description} onChange={e => onChange({ ...city, description: e.target.value })} rows={2} style={{ ...inS, resize: 'vertical' }} /></F>
        </div>
      )}
    </div>
  )
}

function emptyPlanet(): Planet { return { name: '', type: '岩石', diameter: '', tempRange: '', habitability: '', magicDensity: '', magicAttribute: '', species: [], population: '', cityType: '', cities: [], affiliation: '', description: '', satellites: [] } }
function emptySatellite(): Satellite { return { name: '', type: '岩石', diameter: '', tempRange: '', habitability: '', magicDensity: '', magicAttribute: '', species: [], population: '', cityType: '', cities: [], affiliation: '', description: '' } }

function Label({ children }: { children: React.ReactNode }) { return <div style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.08em', marginBottom: 4, fontWeight: 600 }}>{children}</div> }
function SectionHeader({ label, color }: { label: string; color: string }) { return <div style={{ fontSize: 20, color: 'rgba(6, 182, 212, 0.88)', letterSpacing: '0.1em', fontWeight: 600, paddingBottom: 6, borderBottom: `1px solid ${color}25` }}>{label}</div> }
function SubLabel({ color, children }: { color: string; children: React.ReactNode }) { return <div style={{ fontSize: 11, color, letterSpacing: '0.06em', fontWeight: 600, marginBottom: 3, marginTop: 2 }}>{children}</div> }
function F({ label, children, flex }: { label: string; children: React.ReactNode; flex?: number }) { return <div style={{ flex, display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.55)', letterSpacing: '0.04em' }}>{label}</span>{children}</div> }
