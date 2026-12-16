import { useEffect, useRef, useState } from 'react'
import { Icon, IconButton } from '../EditorIcon'
import type { RegionEditor } from '../useRegionEditor'
import PointInspector from './PointInspector'

type Props = { editor: RegionEditor; focus: () => void }
type Dialog = { title: string; name?: string; remove?: () => void | Promise<void>; id?: string }

function ActionDialog({ dialog, editor, close }: {
  dialog: Dialog; editor: RegionEditor; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog className="ed-action-dialog" ref={ref} onCancel={close} aria-label={dialog.title}>
    <form onSubmit={async event => {
      event.preventDefault()
      if (saving) return
      if (dialog.remove) {
        setSaving(true)
        try {
          await dialog.remove()
        } catch (err) {
          setSaving(false)
          setError((err as Error).message)
          return
        }
      } else {
        const name = String(new FormData(event.currentTarget).get('name')).trim()
        const message = editor.saveName(name, dialog.id)
        if (message) { setError(message); return }
      }
      close()
    }}>
      <h2>{dialog.title}</h2>
      {dialog.remove ? <p>确定删除「{dialog.name}」吗？
        {editor.tool === 'region' && '该星区下的航区、航道、世界和城市也会一并删除。'}删除后无法撤销。</p> :
        <input name="name" autoFocus required autoComplete="off" aria-label={editor.label + '名称'}
          placeholder={'请输入' + editor.label + '名称'} defaultValue={dialog.name} />}
      {error && <p role="alert">{error}</p>}
      <div>
        <button className="ed-action" type="button" disabled={saving} onClick={close}>取消</button>
        <button className="ed-action" data-danger={!!dialog.remove} disabled={saving} type="submit">
          {dialog.remove ? '确认删除' : dialog.id ? '保存' : '创建'}
        </button>
      </div>
    </form>
  </dialog>
}

export default function EditorSidebar({ editor, focus }: Props) {
  const { data, label, items, query, setQuery, tool, selection, select, nationId, regionId, nested, spatial } = editor
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const current = useRef<HTMLDivElement>(null)
  const keyword = query.trim().toLowerCase().replace(/\s/g, '')
  const filtered = items.filter(row =>
    [row.name, row.id, row.cell == null ? '' : String(row.cell + 1).padStart(3, '0')]
      .some(value => value.toLowerCase().replace(/\s/g, '').includes(keyword)))
  const ready = nested ? !!regionId : tool === 'nation' || !!nationId
  const context = nested ? regionId : nationId

  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [query, tool, context])

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' })
  }, [selection?.id, tool, editor.points.index])

  return <aside className="ed-sidebar">
    <div className="ed-filters">
      {tool !== 'nation' && <label>国家
        <select aria-label="所属国家" value={nationId} onChange={e => editor.chooseNation(e.target.value)}>
          {data.nations.map(n => <option key={n.nation_id} value={n.nation_id}>{n.name}</option>)}
        </select>
      </label>}
      {nested && <label>星区
        <select aria-label="所属星区" value={regionId} onChange={e => editor.chooseRegion(e.target.value)}>
          {editor.regionList.map(r => <option key={r.region_id} value={r.region_id}>{r.name}</option>)}
        </select>
      </label>}
    </div>

    <div className="ed-list-head">
      <h2>{label}列表 <span>{keyword ? filtered.length + '/' : ''}{items.length}</span></h2>
      {spatial
        ? <button className="ed-action" aria-pressed={editor.section} onClick={editor.toggleSection}>
          <Icon name="cut" />{editor.section ? '恢复全貌' : '中面剖切'}
        </button>
        : <button className="ed-action" disabled={!ready} onClick={() => setDialog({ title: '新建' + label })}>
          <Icon name="plus" />新建{label}
        </button>}
    </div>

    <div className="ed-search">
      <Icon name="search" />
      <input type="search" aria-label={'搜索' + label} placeholder={'搜索' + label + (spatial ? '名称或编号' : '名称')}
        value={query} onChange={e => setQuery(e.target.value)} />
    </div>

    <div className="ed-list" key={tool} ref={list}>
      {filtered.map(row => {
        const active = selection?.id === row.id
        return <div key={row.id} ref={active ? current : null} className="ed-row" data-selected={active}>
          {!nested && <input type="color" aria-label={row.name + '颜色'} title="调整颜色"
            value={row.color || '#f87171'} onChange={e => editor.changeColor(row.id, e.target.value)} />}
          <button className="ed-name" aria-pressed={active} onClick={() => select(active ? null : row.id)}>
            {nested && <Icon name={tool} />}
            <span>{row.name}</span>
            {!spatial && <small>{row.vertices.length} 点</small>}
            {row.cell != null && row.name !== '航区 ' + String(row.cell + 1).padStart(3, '0') &&
              <small>#{String(row.cell + 1).padStart(3, '0')}</small>}
          </button>
          {tool === 'region' && <IconButton title="重命名星区" icon="edit"
            onClick={() => setDialog({ title: '重命名星区', name: row.name, id: row.id })} />}
          {tool === 'district' && <button className="ed-edit" onClick={() => editor.editDistrict(row.name)}>编辑</button>}
        </div>
      })}
      {!filtered.length && <div className="ed-empty">
        {keyword ? '没有匹配的' + label : ready ? '暂无' + label : nested ? '请先创建星区' : '请先创建国家'}
        {keyword && <button onClick={() => setQuery('')}>清空搜索</button>}
      </div>}
    </div>

    {selection && <section className="ed-inspector" key={selection.id}>
      <div className="ed-selected">
        <strong>{selection.name}</strong>
        {(!!selection.vertices.length || selection.cell != null) && <IconButton icon="focus" title="定位所选对象" onClick={focus} />}
        {!spatial && <IconButton icon="trash" title={'删除' + label} data-danger onClick={() =>
          setDialog({ title: '删除' + label, name: selection.name, remove: editor.deleteSelection })} />}
        <IconButton icon="close" title="取消选择" onClick={() => select(null)} />
      </div>
      {editor.editing && <PointInspector points={editor.points} />}
      {editor.editing && tool === 'region' && (editor.points.linked || editor.sharedPoints.some(Boolean)) &&
        <label className="ed-link-edges" title="同步本国星区共用顶点的移动、删除及共边上的插点">
          <input type="checkbox" checked={editor.points.linked} onChange={e => editor.points.setLinked(e.target.checked)} />
          联动共边 <span>共用 {editor.sharedPoints.filter(Boolean).length} 点</span>
        </label>}
      {tool === 'district' && <button className="ed-action"
        disabled={spatial ? selection.cell == null : selection.vertices.length < 3}
        title={!spatial && selection.vertices.length < 3 ? '请先完成航区轮廓' : '查看立体边界和重点恒星系'}
        onClick={() => editor.setInside(true)}>
        <Icon name="region" />进入航区
      </button>}
    </section>}

    {dialog && <ActionDialog dialog={dialog} editor={editor} close={() => setDialog(null)} />}
  </aside>
}
