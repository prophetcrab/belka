import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import DistrictReadout from '../../galaxy/wangting/DistrictReadout'
import { useResource } from '../../hooks/useResource'
import { DRAW_TOOLS, LAYERS } from './constants'
import { loadEditor, type EditorData } from './editorData'
import { useRegionEditor } from './useRegionEditor'
import EditorScene from './EditorScene'
import WorldEditorPopup from './WorldEditorPopup'
import { HelpBox, VertBox } from './panels/shared'
import NationPopup from './panels/NationPopup'
import RegionPopup from './panels/RegionPopup'
import DistrictLeftPopup from './panels/DistrictLeftPopup'
import DistrictRightPanel from './panels/DistrictRightPanel'
import DistrictEditPopup from './panels/DistrictEditPopup'
import WaypointEditPopup from './panels/WaypointEditPopup'
import RouteLeftPopup from './panels/RouteLeftPopup'
import RouteRightPanel from './panels/RouteRightPanel'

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
  const { scene, toolMode, switchTool, selection, spatial, saveError, retrySave } = editor

  return (
    <div className="region-editor w-full h-full bg-black relative">

      <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center bg-black"><div className="w-8 h-8 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" /></div>}>
        <Canvas camera={{ position: [0, 20, 0.5], fov: 35 }} gl={{ antialias: true, alpha: false }}>
          <EditorScene {...scene} distColor="#fbbf24" routeColor="#22d3ee" />
        </Canvas>
      </Suspense>

      <DistrictReadout ref={scene.readout} />
      {saveError && <div role="alert" className="editor-error">{saveError} <button onClick={retrySave}>重试</button></div>}
      {/* 工具栏 + 弹窗 */}
      <div className="ed-toolbar-stack">
        {/* 工具栏 */}
        <div className="ed-perspective">
          <div className="ed-toolbar">
            {DRAW_TOOLS.map(t => {
              const active = toolMode === t.key
              return (
                <button key={t.key} className="ed-tool" onClick={() => switchTool(active ? null : t.key)}
                  data-layer={t.key} aria-pressed={active}>
                  <span className="ed-tool-caption">绘制</span>
                  <span className="ed-tool-label">{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {toolMode === 'nation' && <NationPopup {...editor.nationPanel} />}
        {toolMode === 'region' && <RegionPopup {...editor.regionPanel} />}
        {toolMode === 'district' && <DistrictLeftPopup {...editor.districtFilter} />}
        {toolMode === 'route' && <RouteLeftPopup {...editor.routeFilter} />}
      </div>

      {toolMode === 'district' && editor.districtPanel.distRegionId && (
        <DistrictRightPanel key={editor.districtPanel.distRegionId} {...editor.districtPanel} />
      )}
      {toolMode === 'route' && editor.routeFilter.routeRegionId && <RouteRightPanel {...editor.routePanel} />}

      {toolMode && (
        <div className="ed-instructions">
          {!!selection?.vertices.length && <VertBox name={selection.name} vertices={selection.vertices} />}
          <HelpBox spatial={spatial} />
        </div>
      )}

      {editor.world && <WorldEditorPopup world={editor.world} onSave={editor.handleSaveWorld} onClose={editor.closeWorld} />}
      {editor.districtInfo && <DistrictEditPopup key={editor.districtInfo.districtName} {...editor.districtInfo} />}
      {editor.waypoint && <WaypointEditPopup {...editor.waypoint} />}

      {/* 右下角图层开关 */}
      <div className="ed-layers">
        {LAYERS.map(l => {
          const on = scene.showLayers[l.key]
          return <button key={l.key} onClick={() => editor.toggleLayer(l.key)} className="ed-layer"
            data-layer={l.key} aria-pressed={on}>
            <span className="ed-layer-icon">{l.icon}</span>
            <span>{l.label}</span>
          </button>
        })}
      </div>
    </div>
  )
}
