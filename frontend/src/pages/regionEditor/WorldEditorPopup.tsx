import { useEffect, useRef, useState } from 'react'
import type { World } from '../../types/map'
import { STAR_LABELS } from '../../data/worldOptions'
import { Icon, IconButton } from './EditorIcon'
import WorldInfoPanel from './WorldInfoPanel'
import { useWorldDraft } from './useWorldDraft'
import { BeltFields, PlanetFields, StarFields, StructureIcon } from './system/BodyFields'
import type { Body } from './system/layout'
import SystemPreview from './system/SystemPreview'
import './worldEditorPopup.css'

type Props = { district: string; world: World; onSave: (w: World) => Promise<void>; onClose: () => void }

export default function WorldEditorPopup({ district, world, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [wide, setWide] = useState(false)
  const [saving, setSaving] = useState(false)
  const {
    draft, dirty, system, active, selected, select, planetIndex, moon, body, canRemove,
    info, setInfo, error, setError, confirm, setConfirm, patch, updateStar, updateBody, changeBelt,
    addStar, addPlanet, addMoon, addBelt, remove, shift, addSamples,
  } = useWorldDraft(world)
  const { stars, planets, belts } = draft

  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function close() {
    if (saving) return
    if (confirm) setConfirm(null)
    else if (wide) setWide(false)
    else if (dirty) setConfirm('discard')
    else onClose()
  }

  async function save() {
    const name = draft.name.trim()
    if (!name || name.includes('/')) {
      select('')
      setWide(false)
      setError('请输入恒星系名称，名称中不能包含 /')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name })
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  const titles = { star: '恒星', planet: '行星', moon: '卫星', belt: '小行星带' }

  function row(item: Body) {
    return <button key={item.id} className="sys-node" data-kind={item.kind}
      aria-pressed={item.id === active && !info} onClick={() => select(item.id)}>
      {item.structure ? <StructureIcon kind={item.structure} /> : <i style={{ color: item.tint }} />}
      <span>{item.name}</span><small>{item.structure || STAR_LABELS[item.type] || item.type}</small>
    </button>
  }

  return <dialog ref={dialog} className="sys-editor" aria-label="世界编辑器" data-wide={wide}
    onCancel={event => { event.preventDefault(); close() }}>
    <header className="sys-head">
      <div><Icon name="world" /><h1>{world.name ? '编辑世界' : '新建世界'}</h1><span>{district}</span></div>
      <strong>{draft.name || '未命名恒星系'}</strong>
      <div>
        <button className="ed-action" aria-pressed={info} onClick={() => { setInfo(!info); setWide(false) }}>资料总览</button>
        <button className="ed-action sys-save" disabled={saving || !!confirm} onClick={save}>
          <Icon name="check" />{saving ? '保存中…' : '保存世界'}
        </button>
        <IconButton icon="close" title="关闭世界编辑器" disabled={saving} onClick={close} />
      </div>
    </header>

    <div className="sys-main" inert={saving || !!confirm}>
      <nav className="sys-tree" aria-label="恒星系天体">
        <button className="sys-root" aria-pressed={!active && !info} onClick={() => select('')}>
          <Icon name="layers" />星系设置
        </button>
        <div className="sys-section">恒星 · {stars.length} / 4
          <IconButton icon="plus" title="添加恒星" disabled={stars.length >= 4} onClick={addStar} />
        </div>
        {system.bodies.filter(b => b.kind === 'star').map(row)}
        <div className="sys-section">行星 · {planets.length}
          <div>
            <IconButton icon="station" title="添加人工构造体" onClick={() => addPlanet(true)} />
            <IconButton icon="plus" title="添加行星" onClick={() => addPlanet()} />
          </div>
        </div>
        {system.bodies.filter(b => b.kind === 'planet' || b.kind === 'moon').map(row)}
        {!planets.length && <div className="sys-starter">
          <p>可逐个添加行星，也可以从四颗示例行星开始编辑。</p>
          <button className="ed-action" onClick={addSamples}>添加示例行星</button>
        </div>}
        <div className="sys-section">小行星带 · {belts.length}
          <IconButton icon="plus" title="添加小行星带" onClick={addBelt} />
        </div>
        {system.bodies.filter(b => b.kind === 'belt').map(row)}
      </nav>

      <SystemPreview system={system} selected={selected} select={item => select(item.id)}
        wide={wide} expand={() => setWide(!wide)} />

      <aside className="sys-inspector" key={info ? 'info' : active}>
        {info ? <WorldInfoPanel world={draft} /> : <>
          <div className="sys-heading">
            <h2>{selected ? titles[selected.kind] : '星系设置'}</h2>
            {selected && canRemove && <IconButton icon="trash" title={selected.belt ? '移除小行星带' : '移除天体'} data-danger onClick={() => setConfirm('remove')} />}
          </div>
          {!selected && <>
            <label>恒星系名称<input placeholder="输入世界名称" value={draft.name} onChange={e => patch({ name: e.target.value })} /></label>
            <label>势力归属<input placeholder="所属势力" value={draft.affiliation} onChange={e => patch({ affiliation: e.target.value })} /></label>
            <label>世界简介<textarea placeholder="记录该恒星系的特征与历史" rows={5} value={draft.description}
              onChange={e => patch({ description: e.target.value })} /></label>
            {draft.position && <div className="sys-position">星盘坐标
              {draft.position.map((v, i) => <span key={i}>{(draft.position?.length === 3 ? 'XYZ' : 'XZ')[i]}　{v.toFixed(5)}</span>)}
            </div>}
          </>}
          {selected?.belt && <BeltFields belt={selected.belt} planets={planets} change={changeBelt} />}
          {selected?.kind === 'star' && <StarFields star={stars[selected.index]} update={updateStar} />}
          {selected?.kind === 'planet' && <>
            <div className="sys-order">
              <span>第 {planetIndex + 1} 轨道</span>
              <IconButton icon="left" title="向内移动" disabled={!planetIndex} onClick={() => shift(-1)} />
              <IconButton icon="right" title="向外移动" disabled={planetIndex === planets.length - 1} onClick={() => shift(1)} />
            </div>
            <button className="ed-action" onClick={addMoon}>＋ 添加卫星</button>
          </>}
          {body && <PlanetFields body={body} moon={moon} change={updateBody} />}
        </>}
      </aside>
    </div>
    {error && <div className="editor-error" role="alert">{error}<button onClick={() => setError('')}>关闭</button></div>}
    {confirm && <div className="sys-confirm">
      <div role="alertdialog" aria-label="确认更改">
        <p>{confirm === 'discard' ? '放弃本次未保存的编辑？' : '移除「' + selected?.name + (selected?.belt ? '」？' : '」及其下属资料？')}</p>
        <button className="ed-action" autoFocus onClick={() => setConfirm(null)}>取消</button>
        <button className="ed-action" data-danger onClick={confirm === 'discard' ? onClose : remove}>
          {confirm === 'discard' ? '放弃修改' : '确认移除'}
        </button>
      </div>
    </div>}
  </dialog>
}
