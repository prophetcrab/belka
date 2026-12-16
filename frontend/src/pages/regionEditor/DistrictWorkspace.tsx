import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Vector3 } from 'three'
import { districtMap } from '../../galaxy/wangting/map'
import { partition } from '../../galaxy/wangting/partition'
import { useElementSize } from '../../hooks/useElementSize'
import type { World } from '../../types/map'
import DistrictBackdrop from '../administration/DistrictBackdrop'
import DistrictWire from '../administration/DistrictWire'
import SystemMap from '../administration/SystemMap'
import WorldMarker from '../administration/WorldMarker'
import { projectDistrict } from '../administration/districtCamera'
import { districtSpace, prepareSpace, type DistrictSpace } from '../administration/districtSpace'
import { useDistrictOrbit } from '../administration/useDistrictOrbit'
import { Icon, IconButton } from './EditorIcon'
import DistrictEditPopup from './panels/DistrictEditPopup'
import { onChord, pickChord, projectWorld, suggestedChord, worldPoint, type Chord } from './positionInDistrict'
import type { RegionEditor } from './useRegionEditor'
import { emptyWorld } from './worldDraft'
import WorldEditorPopup from './WorldEditorPopup'
import '../administration/districtView.css'
import './districtWorkspace.css'

type Props = { editor: RegionEditor; district: NonNullable<RegionEditor['selection']> }
type Placement = { index: number; chord?: Chord; depth: number }

export default function DistrictWorkspace({ editor, district }: Props) {
  const { regionId, parent, setInside } = editor
  const space = useMemo(() => {
    try {
      const cell = district.cell == null ? partition(district.vertices, 1).cells[0]
        : districtMap(regionId, parent.vertices).cells[district.cell]
      if (cell?.volume) return districtSpace(cell)
    } catch {
      return null
    }
  }, [district, regionId, parent])
  if (!space) return <div className="editor-status">
    <div>无法生成立体航区，请检查边界。 <button className="ed-action" onClick={() => setInside(false)}>返回航区列表</button></div>
  </div>
  return <SpaceEditor editor={editor} district={district} space={space} />
}

function SpaceEditor({ editor, district, space }: Props & { space: DistrictSpace }) {
  const { regionId, parent, data, setInside } = editor
  const owner = regionId + '/' + district.name
  const worlds = data.worlds[owner] ?? []
  const model = useMemo(() => prepareSpace(space), [space])
  const orbit = useDistrictOrbit(model.center, '斜视')
  const stage = useRef<HTMLDivElement>(null)
  const size = useElementSize(stage, { width: 800, height: 600 })
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [system, setSystem] = useState<World | null>(null)
  const [draft, setDraft] = useState<{ index: number; world: World } | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const start = useRef<{ x: number; y: number } | null>(null)
  const { lens, paths } = projectDistrict(space, model, orbit.view, { ...size, originX: 0, originY: 0, progress: 1 })
  const proposed = placement?.chord && onChord(placement.chord, placement.depth)
  const marker = proposed && projectWorld(lens, proposed)
  const editingPosition = placement && placement.index >= 0
  const positions = useMemo(() => worlds.map(w => w.position && worldPoint(model, w.position)), [model, worlds])

  function cancel() {
    setSystem(null)
    setPlacement(null)
    setDeleting(null)
    setError('')
  }

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.isComposing || draft || busy || editor.districtInfo || event.key !== 'Escape') return
      if (system) setSystem(null)
      else if (placement || deleting != null) cancel()
      else setInside(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [draft, busy, placement, deleting, setInside, editor.districtInfo, system])

  function begin(index: number) {
    cancel()
    const current = positions[index]
    const pos = current && projectWorld(lens, current)
    const chord = current ? pos && pickChord(lens, pos.left, pos.top) : suggestedChord(lens, positions)
    if (!chord) {
      setPlacement({ index, depth: .5 })
      setError('请在航区边界内选择位置')
      return
    }
    const length = chord.front.distanceTo(chord.back)
    const ratio = current ? chord.front.distanceTo(new Vector3(...current)) / length : .5
    setPlacement({ index, chord, depth: Math.min(.98, Math.max(.02, ratio)) })
  }

  function pick(event: PointerEvent<SVGSVGElement>) {
    const down = start.current
    start.current = null
    if (!placement || !down || !event.isPrimary || event.button !== 0 || busy) return
    if (Math.hypot(down.x - event.clientX, down.y - event.clientY) > 4) return
    const box = event.currentTarget.getBoundingClientRect()
    const chord = pickChord(lens, event.clientX - box.left, event.clientY - box.top)
    setError(chord ? '' : '请在航区边界内选择位置')
    setPlacement({ ...placement, chord })
  }

  function edit(index: number) {
    cancel()
    setDraft({ index, world: worlds[index] })
  }

  async function commitPosition() {
    if (!placement || !proposed) return
    const { index } = placement
    if (index < 0) {
      setDraft({ index, world: { ...emptyWorld(), position: proposed } })
      return
    }
    setBusy(true)
    try {
      await data.repositionWorld(regionId, district.name, worlds[index].name, proposed)
      cancel()
    } catch (err) {
      setError((err as Error).message)
    } finally { setBusy(false) }
  }

  async function remove(index: number) {
    setBusy(true)
    try {
      await data.removeWorld(regionId, district.name, worlds[index].name)
      cancel()
    } catch (err) {
      setError((err as Error).message)
    } finally { setBusy(false) }
  }

  return <div className="region-editor ds-workspace">
    <header className="ed-header">
      <button className="ds-back" disabled={busy} onClick={() => setInside(false)}><Icon name="back" />返回航区列表</button>
      <h1>
        <span>{parent.name}</span><Icon name="right" /><strong title={district.name}>{district.name}</strong>
        <IconButton icon="edit" title="编辑航区" disabled={busy || !!placement || deleting !== null || !!system}
          onClick={() => editor.editDistrict(district.name)} />
      </h1>
      <span className="ds-badge"><Icon name="region" />{system ? '星系图' : '立体航区'}</span>
    </header>
    <div className="ed-workspace">
      <aside className="ed-sidebar-wrap ds-sidebar">
        <div className="ed-list-head"><h2>重点恒星系 <span>{worlds.length}</span></h2></div>
        <button className="ed-action" disabled={busy || !!placement} onClick={() => begin(-1)}>
          <Icon name="plus" />新建世界
        </button>
        <div className="ds-worlds">
          {!worlds.length && <p>本航区暂无重点恒星系</p>}
          {worlds.map((world, i) => <div key={world.name} data-current={world === system}>
            <button className="ds-world" disabled={!!placement || busy} onClick={() => edit(i)}>
              <i style={{ color: world.stars[0]?.color }} />
              <span><strong>{world.name}</strong><small>{world.stars.length} 恒星 · {world.planets.length} 行星</small></span>
              <Icon name="edit" />
            </button>
            {deleting === i
              ? <div className="ds-remove">
                <span>删除「{world.name}」及其天体？</span>
                <button disabled={busy} onClick={cancel}>取消</button>
                <button disabled={busy} onClick={() => remove(i)}>确认删除</button>
              </div>
              : <div className="ds-world-actions">
                <button disabled={!!placement || busy} onClick={() => begin(i)}><Icon name="focus" />调整位置</button>
                <IconButton disabled={!!placement || busy} icon="trash" title="删除世界"
                  onClick={() => { setSystem(null); setDeleting(i) }} />
              </div>}
          </div>)}
        </div>
        {proposed && <div className="ds-coords">
          <span>星盘坐标</span>{proposed.map((value, i) => <div key={i}>{'XYZ'[i]} <b>{value.toFixed(5)}</b></div>)}
        </div>}
      </aside>
      <main ref={stage} className="ed-stage ds-space" data-system={!!system}>
        <DistrictBackdrop lens={lens} />
        <div className="ds-orbit-tools" inert={!!system}>
          <svg className="atlas-orbit" data-placing={!!placement} ref={orbit.plot}
            aria-label={district.name + '立体地图'} viewBox={'0 0 ' + size.width + ' ' + size.height}
            {...orbit.events} onPointerDown={event => {
              start.current = event.button === 0 ? { x: event.clientX, y: event.clientY } : null
              orbit.events.onPointerDown(event)
            }} onPointerUp={pick}>
            <DistrictWire paths={paths} lens={lens} />
          </svg>
          {positions.map((pos, i) => {
            if (!pos || i === placement?.index) return null
            return <WorldMarker key={worlds[i].name} world={worlds[i]} point={pos} lens={lens}
              zoomBy={orbit.zoomBy} disabled={!!placement || busy || deleting !== null} enter={setSystem} />
          })}
          {marker && <div className="ds-pin ds-target" style={marker}><i /><span>{editingPosition ? '新位置' : '新世界'}</span></div>}
          <div className="atlas-angles" aria-label="航区视角">
            {Object.entries(orbit.angles).map(([name, angle]) => <button key={name}
              aria-pressed={orbit.view.interior === angle.interior && orbit.view.yaw === angle.yaw && orbit.view.pitch === angle.pitch}
              onClick={() => orbit.orient(angle)}>{name}</button>)}
          </div>
          <div className="ed-view">
            <IconButton icon="fit" title="重置视角" onClick={orbit.reset} />
            <div className="ed-zoom">
              <IconButton icon="plus" title="放大" onClick={() => orbit.zoomBy(1.3)} />
              <IconButton icon="minus" title="缩小" onClick={() => orbit.zoomBy(1 / 1.3)} />
            </div>
          </div>
          {placement && <div className="ed-dock ds-dock">
            <label>纵深<input aria-label="放置纵深" disabled={busy || !marker} type="range" min="2" max="98" value={Math.round(placement.depth * 100)}
              onChange={e => setPlacement({ ...placement, depth: +e.target.value / 100 })} />
              {Math.round(placement.depth * 100)}%</label>
            <button disabled={busy} onClick={cancel}>取消</button>
            <button className="ed-finish" disabled={busy || !marker} onClick={commitPosition}>
              {editingPosition ? '确认位置' : '编辑世界'}<Icon name="right" />
            </button>
          </div>}
          {error && <div role="alert" className="editor-error">{error}</div>}
        </div>
        {system && <SystemMap world={system} district={district.name} back={() => setSystem(null)} />}
      </main>
    </div>
    <footer className="ed-statusbar">
      <span>{district.cell != null && '#' + String(district.cell + 1).padStart(3, '0')}</span>
      <div>{system ? system.name : placement ? '点击边界内选点，拖动滑块调整纵深' : '双击世界查看星系图　·　点击左侧列表编辑'}</div>
      <span>{system ? 'Esc 返回航区' : '拖动旋转　·　滚轮缩放　·　放大后右键平移'}</span>
    </footer>
    {editor.districtInfo && <DistrictEditPopup {...editor.districtInfo} />}
    {draft && <WorldEditorPopup world={draft.world} district={district.name} source={data} onClose={() => setDraft(null)}
      onSave={async world => {
        await data.storeWorld(owner, draft.index, world)
        setDraft(null)
        cancel()
      }} />}
  </div>
}
