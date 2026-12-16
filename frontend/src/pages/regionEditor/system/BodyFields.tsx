import { CITY_TYPES, PLANET_TYPES, ROYAL_ORBIT, SATELLITE_TYPES, SPECIES_LIST, STAR_LABELS, STAR_TYPES } from '../../../data/worldOptions'
import { STAR_COLORS } from '../../../styles/worldPalette'
import { bodyTypeLabel, diameterKm, minerals, structures } from './appearance'
import type { AsteroidBelt, City, Planet, Satellite, Structure, WorldStar } from '../../../types/map'
import { IconButton } from '../EditorIcon'
import AffiliationField from './AffiliationField'

function Diameter({ value = '', change }: { value?: string; change: (value: string) => void }) {
  return <label>直径（km）
    <input placeholder="按类型估算" value={value} onChange={e => change(e.target.value)} />
    {value.trim() && !diameterKm(value) && <small className="sys-warning">未识别正数，预览采用默认尺寸</small>}
  </label>
}

export function StructureIcon({ kind }: { kind: Structure }) {
  const style = structures[kind]
  return <svg className="sys-glyph" viewBox="0 0 24 24" aria-hidden="true" stroke={style.tint}
    fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}><path d={style.icon} /></svg>
}

export function BeltFields({ belt, planets, change }: {
  belt: AsteroidBelt; planets: Planet[]; change: (patch: Partial<AsteroidBelt>) => void
}) {
  const name = (i: number) => planets[i].name || '行星 ' + (i + 1)
  return <>
    <label>小行星带名称<input value={belt.name} placeholder="未命名小行星带" onChange={e => change({ name: e.target.value })} /></label>
    <label>轨道位置
      <select value={belt.after} onChange={e => change({ after: +e.target.value })}>
        <option value={0}>{planets.length ? '恒星与' + name(0) + '之间' : '恒星外围'}</option>
        {planets.map((_, i) => <option value={i + 1} key={i}>
          {name(i)}{i + 1 < planets.length ? '与' + name(i + 1) + '之间' : '外侧'}
        </option>)}
      </select>
    </label>
    <div className="sys-choices" role="group" aria-label="带区材质">
      <span>带区材质</span>
      {(Object.keys(minerals) as AsteroidBelt['material'][]).map(key =>
        <button key={key} aria-pressed={belt.material === key} onClick={() => change({ material: key })}>
          <i style={{ background: 'linear-gradient(115deg, ' + minerals[key].join(',') + ')' }} />{key}
        </button>)}
    </div>
    {(['width', 'density'] as const).map(key => {
      const title = key === 'width' ? '带宽' : '密度'
      return <label className="sys-slider" key={key}>
        <span>{title}<b>{belt[key]}%</b></span>
        <input type="range" min="1" max="100" aria-label={title} value={belt[key]}
          onChange={e => change({ [key]: +e.target.value })} />
      </label>
    })}
  </>
}

export function StarFields({ star, update }: { star: WorldStar; update: (star: WorldStar) => void }) {
  return <>
    <label>恒星名称<input value={star.name} placeholder="未命名恒星" onChange={e => update({ ...star, name: e.target.value })} /></label>
    <label>恒星类型
      <select value={star.type} onChange={e => update({ ...star, type: e.target.value, color: STAR_COLORS[e.target.value] })}>
        {STAR_TYPES.map(type => <option key={type} value={type}>{STAR_LABELS[type]}</option>)}
      </select>
    </label>
    <Diameter value={star.diameter} change={diameter => update({ ...star, diameter })} />
    <label>发光颜色
      <input type="color" value={star.color} onChange={e => update({ ...star, color: e.target.value })} />
    </label>
    <div className="sys-swatches">
      {STAR_TYPES.map(t => <button key={t} title={STAR_LABELS[t] + '配色'} style={{ background: STAR_COLORS[t] }}
        aria-pressed={STAR_COLORS[t] === star.color} onClick={() => update({ ...star, color: STAR_COLORS[t] })} />)}
    </div>
  </>
}

function Cities({ cities, update }: { cities: City[]; update: (next: City[]) => void }) {
  function change(i: number, patch: Partial<City>) {
    update(cities.map((c, j) => i === j ? { ...c, ...patch } : c))
  }
  return <>
    {cities.map((city, i) => <div className="sys-city" key={i}>
      <div><strong>城市 {i + 1}</strong><IconButton icon="trash" title="删除城市" data-danger
        onClick={() => update(cities.filter((_, j) => i !== j))} /></div>
      <div className="sys-pair">
        <label>城市名称<input value={city.name} onChange={e => change(i, { name: e.target.value })} /></label>
        <label>人口<input value={city.population} onChange={e => change(i, { population: e.target.value })} /></label>
      </div>
      <AffiliationField value={city.affiliation} change={affiliation => change(i, { affiliation })} />
      <label>城市简介<textarea rows={2} value={city.description} onChange={e => change(i, { description: e.target.value })} /></label>
    </div>)}
    <button className="ed-action" onClick={() => update([...cities, { name: '', population: '', affiliation: '', description: '' }])}>
      ＋ 添加城市
    </button>
  </>
}

export function PlanetFields({ body, moon, canAddOrbit, change }: {
  body: Satellite; moon: boolean; canAddOrbit: boolean; change: (patch: Partial<Satellite>) => void
}) {
  const kind = moon ? '卫星' : '行星'
  return <>
    <label>{kind}名称<input value={body.name} placeholder={'未命名' + kind} onChange={e => change({ name: e.target.value })} /></label>
    <label>{kind}类型<select value={body.type} onChange={e => change({ type: e.target.value })}>
      {(moon ? SATELLITE_TYPES : PLANET_TYPES).map(t =>
        <option key={t} value={t}>{bodyTypeLabel(t, body.cityType)}</option>)}
      {moon && (canAddOrbit || body.type === ROYAL_ORBIT) && <option>{ROYAL_ORBIT}</option>}
    </select></label>
    {body.type === ROYAL_ORBIT && <div className="sys-orbit-note">
      人工内星环 · 人工外星环 · 永恒之心<br />与主星同心，直径按建筑群外缘计算。
    </div>}
    {body.type === '人工构造体' && <div className="sys-choices" role="group" aria-label="构造体类型">
      <span>构造体类型</span>
      {(Object.keys(structures) as Structure[]).map(kind => <button key={kind}
        aria-pressed={kind === (body.structure || '太空港')} onClick={() => change({ structure: kind })}>
        <StructureIcon kind={kind} />{kind}
      </button>)}
    </div>}
    <div className="sys-pair">
      <Diameter value={body.diameter} change={diameter => change({ diameter })} />
      <label>人口<input value={body.population} onChange={e => change({ population: e.target.value })} /></label>
    </div>
    <label>温度范围（°C）<input value={body.tempRange} placeholder="最低 ~ 最高" onChange={e => change({ tempRange: e.target.value })} /></label>
    <div className="sys-pair">
      <label>魔力浓度（mu）<input value={body.magicDensity} onChange={e => change({ magicDensity: e.target.value })} /></label>
      <label>魔力属性<input value={body.magicAttribute} onChange={e => change({ magicAttribute: e.target.value })} /></label>
    </div>
    <div className="sys-pair">
      <label>宜居性<select value={body.habitability} onChange={e => change({ habitability: e.target.value })}>
        <option value="">—</option><option>宜居</option><option>非宜居</option>
      </select></label>
      <label>城市类型<select value={body.cityType} onChange={e => change({ cityType: e.target.value })}>
        <option value="">—</option>{CITY_TYPES.map(t => <option key={t}>{t}</option>)}
      </select></label>
    </div>
    {(body.habitability === '宜居' || body.species.length > 0) && <div className="sys-species">
      <span>适应物种</span>
      {SPECIES_LIST.map(name => {
        const active = body.species.includes(name)
        return <button key={name} aria-pressed={active}
          onClick={() => change({ species: active ? body.species.filter(s => s !== name) : [...body.species, name] })}>{name}</button>
      })}
    </div>}
    <AffiliationField value={body.affiliation} change={affiliation => change({ affiliation })} />
    <label>简介<textarea rows={3} value={body.description} onChange={e => change({ description: e.target.value })} /></label>
    <Cities cities={body.cities} update={cities => change({ cities })} />
  </>
}
