import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import DistrictReadout from '../../galaxy/wangting/DistrictReadout'
import { useResource } from '../../hooks/useResource'
import { DRAW_TOOLS, LAYERS } from './constants'
import { loadEditor, type EditorData } from './editorData'
import { useRegionEditor, type RegionEditor } from './useRegionEditor'
import type { CameraActions } from './EditorCamera'
import { Icon, IconButton } from './EditorIcon'
import EditorSurface from './EditorSurface'
import DistrictWorkspace from './DistrictWorkspace'
import EditorSidebar from './panels/EditorSidebar'
import DistrictEditPopup from './panels/DistrictEditPopup'

import './regionEditorPage.css'
import './panels/panels.css'

export default function RegionEditorPage() {
  const { data, error } = useResource(loadEditor)
  if (!data) return <div role="status" className="editor-status">
    {error ? `地图读取失败：${error.message}，请刷新重试` : '正在加载地图…'}
  </div>
  return <RegionEditor initial={data} />
}

function RegionEditor({ initial }: { initial: EditorData }) {
  const editor = useRegionEditor(initial)
  const { tool, selection, points, inspect, editing, data } = editor
  const { dirty, saving, saveError, retrySave } = data
  const [panel, setPanel] = useState(true)
  const camera = useRef<CameraActions>(null)
  const coords = useRef<HTMLSpanElement>(null)
  const help = useRef<HTMLDialogElement>(null)
  const hint = inspect ? '点击选择航区　·　右键拖动旋转'
    : editing ? points.adding ? '点击加点　·　拖动顶点调整　·　Esc 停止加点' : '拖动顶点调整　·　点击边线插入顶点'
      : '选择' + editor.label + '开始编辑'
  const focus = () => {
    if (inspect && selection?.cell != null) camera.current?.locateCell(editor.regionId, selection.cell, editor.section)
    else if (selection?.vertices.length) camera.current?.focus(selection.vertices)
  }

  // 只在选中已有对象时定位。增删或移动顶点不能让镜头跟着跳。
  useEffect(() => {
    if (!inspect) focus()
  }, [tool, selection?.id])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || editor.inside || editor.districtInfo || document.querySelector('dialog[open]')) return
      const target = event.target
      if (target instanceof HTMLElement && (target.matches('input,select,textarea') || target.isContentEditable)) return
      const key = event.key.toLowerCase()
      if (event.ctrlKey || event.metaKey) {
        if (editing && (key === 'z' || key === 'y')) {
          event.preventDefault()
          points.undo(key === 'y' || event.shiftKey)
        }
        return
      }
      if (event.altKey) return
      if (key === 'escape') {
        if (editing && points.adding) points.setAdding(false)
        else if (editing && points.index !== null) points.select(null)
        else editor.select(null)
      } else if (key === 'f') focus()
      else if (key === '0') camera.current?.reset()
      else if (editing && key === 'delete' && !event.repeat) points.remove()
      else if (editing && key === 'g') points.setSnap(!points.snap)
      else if (editing && key === 'a') points.setAdding(true)
      else if (editing && key === 'v') points.setAdding(false)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })

  if (editor.inside && selection) return <DistrictWorkspace editor={editor} district={selection} />

  return (
    <div className="region-editor">
      <header className="ed-header">
        <div className="ed-brand">
          <Link className="ed-icon-btn" to="/" aria-label="返回主页" title={dirty ? '等待自动保存' : '返回主页'}
            aria-disabled={dirty} onClick={event => { if (dirty) event.preventDefault() }}><Icon name="back" /></Link>
          <h1>地图编辑器</h1>
        </div>
        <nav className="ed-tabs" aria-label="编辑对象">
          {DRAW_TOOLS.map(t => <button key={t.key} aria-pressed={tool === t.key}
            onClick={() => { if (t.key !== tool) editor.switchTool(t.key); setPanel(true) }}>
            <Icon name={t.key} />{t.label}
          </button>)}
        </nav>
        <div className="ed-extras">
          <span className="ed-save-state" role="status" data-dirty={dirty} data-error={!!saveError}>
            {saveError ? '保存失败' : saving ? '保存中…' : dirty ? '等待保存' : '已保存'}
          </span>
          <IconButton icon="help" title="操作说明" onClick={() => help.current?.showModal()} />
        </div>
      </header>

      <div className="ed-workspace">
        <div className="ed-sidebar-wrap" hidden={!panel}>
          <EditorSidebar editor={editor} focus={focus} />
          <div className="ed-layers">
            <h2><Icon name="layers" />图层显示</h2>
            <div>{LAYERS.map(l => <button key={l.key} data-layer={l.key} aria-pressed={editor.layers[l.key]}
              title={(editor.layers[l.key] ? '隐藏' : '显示') + l.label + '图层'}
              onClick={() => editor.toggleLayer(l.key)}><Icon name={l.key} />{l.label}</button>)}</div>
          </div>
        </div>

        <main className="ed-stage">
          <EditorSurface editor={editor} camera={camera} coords={coords} />
          <IconButton icon="panel" title={panel ? '收起侧栏' : '展开侧栏'} aria-expanded={panel} onClick={() => setPanel(!panel)} />
          {editing && <EditDock editor={editor} />}
          {saveError && <div role="alert" className="editor-error">{saveError} <button onClick={retrySave}>重试</button></div>}
        </main>
      </div>
      <footer className="ed-statusbar">
        <span ref={coords}>{inspect ? '三维视图' : 'X  —     Z  —'}</span>
        <div>{hint}</div>
        <span>左键拖动平移　·　滚轮缩放</span>
      </footer>

      <DistrictReadout ref={editor.readout} />
      <dialog ref={help} className="ed-action-dialog ed-help" aria-label="操作说明">
        <h2>操作说明<IconButton icon="close" title="关闭" onClick={() => help.current?.close()} /></h2>
        {[
          ['左键拖动 / 滚轮', '平移 / 缩放'], ['右键拖动', '旋转立体航区'],
          ['进入航区', '在立体航区中放置或编辑重点恒星系'],
          ['F / 0', '定位所选对象 / 重置视角'], ['V / A', '选点 / 加点'],
          ['拖动顶点 / 点击边线', '移动 / 插入顶点'], ['G', '切换 0.1 单位网格吸附'],
          ['联动共边', '同步编辑相邻星区的共边和金色顶点'],
          ['Delete', '删除选中的点'], ['Ctrl + Z / Ctrl + Y', '撤销 / 重做当前对象的顶点修改'],
          ['Esc', '取消当前操作或选择'],
        ].map(([key, text]) => <p key={key}><kbd>{key}</kbd>{text}</p>)}
      </dialog>
      {editor.districtInfo && <DistrictEditPopup key={editor.districtInfo.districtName} {...editor.districtInfo} />}
    </div>
  )
}

function EditDock({ editor }: { editor: RegionEditor }) {
  const { points, select } = editor
  return <div className="ed-dock" role="group" aria-label="顶点编辑">
    <button aria-pressed={!points.adding} title="选点 (V)" onClick={() => points.setAdding(false)}>
      <Icon name="select" />选点
    </button>
    <button aria-pressed={points.adding} title="加点 (A)" onClick={() => points.setAdding(true)}>
      <Icon name="edit" />加点
    </button>
    <button aria-pressed={points.snap} title="网格吸附 (G)" onClick={() => points.setSnap(!points.snap)}>
      <Icon name="snap" />吸附
    </button>
    <i />
    <IconButton icon="undo" title="撤销 (Ctrl+Z)" disabled={!points.canUndo} onClick={() => points.undo()} />
    <IconButton icon="redo" title="重做 (Ctrl+Y)" disabled={!points.canRedo} onClick={() => points.undo(true)} />
    <i />
    <button className="ed-finish" onClick={() => select(null)}><Icon name="check" />完成</button>
  </div>
}
