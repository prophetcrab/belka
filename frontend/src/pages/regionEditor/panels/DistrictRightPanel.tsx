import type { RegionEditor } from '../useRegionEditor'
import { useEffect, useRef, useState } from 'react'
import type { SubRegion, World } from '../../../types/map'

function DistrictRightPanel({
  distList, distRegionId, worlds, collapsedDists, selectedDistIdx,
  setSelectedDistIdx, spatial, section, setSection, toggleDistCard,
  handleCreateWorld, handleDeleteWorld, handleEditWorld, handleNewDistrict, handleUndoDist,
  handleDeleteDist, onEditDistrict,
}: RegionEditor['districtPanel']) {
  const [search, setSearch] = useState('')
  const active = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!spatial || selectedDistIdx == null) return
    active.current?.scrollIntoView({ block: 'nearest' })
  }, [spatial, selectedDistIdx])
  return (
    <div className="ed-district-panel">
      {/* 标题栏 */}
      <div className="ed-panel-header">
        <span className="ed-district-marker" />
        <span className="ed-district-label">航区</span>
        <span className="ed-district-total">— {distList.length}个</span>
        {spatial && <button aria-pressed={section} onClick={() => { setSection(!section); setSelectedDistIdx(null) }}
          className="draw-action ed-section-toggle">
          {section ? '恢复全貌' : '中面剖切'}
        </button>}
      </div>

      {spatial && <input type="search" placeholder="搜索航区名称或编号" value={search}
        onChange={event => { setSearch(event.target.value); setSelectedDistIdx(null) }}
        className="ed-district-search" />}
      {/* 卡片列表 */}
      <div className="ed-panel-scroll">
        {distList.map((sr: SubRegion, i: number) => {
          const wk = `${distRegionId}/${sr.name}`
          const wList = worlds[wk] || []
          const collapsed = collapsedDists.has(sr.name)
          const sel = selectedDistIdx === i
          const code = sr.cell_index == null ? '' : String(sr.cell_index + 1).padStart(3, '0')
          if (spatial && !sel && !sr.name.includes(search.trim()) && !code.includes(search.trim())) return null
          return (
            <div key={sr.name} ref={sel ? active : undefined}
              className="ed-shape-card" data-selected={sel}>
              <div className="ed-district-row">
                <span onClick={() => toggleDistCard(sr.name)} className="ed-arrow" data-selected={sel} data-collapsed={collapsed}
                >▶</span>
                <span className="ed-shape-dot" data-selected={sel} />
                <span onClick={() => {
                  if (spatial && !sel) setSection(false)
                  setSelectedDistIdx(sel ? null : i)
                }} className="ed-shape-name" data-selected={sel}>{sr.name}</span>
                <button onClick={(e) => { e.stopPropagation(); onEditDistrict(sr.name) }} className="ed-edit-district"
                >编辑</button>
                {(!spatial || !sr.name.startsWith('航区 ')) &&
                  <span className="ed-district-summary">
                    {spatial ? '#' + code : sr.vertices.length}
                  </span>}
                {sel && <span className="ed-tool-caption" data-spatial={spatial}>{spatial ? '已选中' : '● 绘制中'}</span>}
              </div>
              {!collapsed && (
                <div className="ed-shape-body">
                  <div className="ed-divider" />
                  {wList.map((w: World, wi: number) => (
                    <div key={wi} className="ed-list-item"
                      onDoubleClick={() => handleEditWorld(sr.name, w.name)}
                      title="双击编辑"
                    >
                      <span className="ed-world-symbol">✦</span>
                      <span className="ed-item-title">{w.name || '(未命名)'}</span>
                      <button onClick={() => handleDeleteWorld(sr.name, w.name)}
                        className="ed-remove-world"
                      >✕</button>
                    </div>
                  ))}
                  <button onClick={() => handleCreateWorld(sr.name)} className="ed-add-world"
                  >+ 新建世界</button>
                </div>
              )}
            </div>
          )
        })}
        {!distList.length && (
          <div className="ed-districts-empty">
            该星区下暂无航区
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      {!spatial && <div className="ed-panel-footer">
        <button onClick={handleNewDistrict} className="draw-action draw-new">+ 新建航区</button>
        <button onClick={handleUndoDist} disabled={selectedDistIdx === null || !distList[selectedDistIdx]?.vertices.length}
          className="draw-action draw-undo">↩ 撤销上一点</button>
        <button onClick={handleDeleteDist} disabled={selectedDistIdx === null}
          className="draw-action draw-delete">✕ 删除选中</button>
      </div>}
    </div>
  )
}

export default DistrictRightPanel
