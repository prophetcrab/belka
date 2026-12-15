import type { RegionEditor } from '../useRegionEditor'
import type { Nation, RegionRecord } from '../../../types/map'

function RegionPopup({
  nations, regionNationId, regionList, selectedRegionId, setRegionNationId,
  setSelectedRegionId, updateRegion, handleNewRegion, handleUndoRegion, handleDeleteRegion,
}: RegionEditor['regionPanel']) {
  return (
    <div className="ed-stack">
      {/* 选择国家 */}
      <div className="ed-perspective">
        <div className="ed-region-filter">
          <div className="ed-filter-label">选择国家</div>
          <div className="ed-nation-options">
            {nations.map((n: Nation) => {
              const sel = n.nation_id === regionNationId
              return <div key={n.nation_id} onClick={() => { setRegionNationId(n.nation_id); setSelectedRegionId(null) }} className="ed-option" data-selected={sel}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 星区列表 */}
      <div className="ed-perspective">
        <div className="ed-region-filter">
          <div className="ed-filter-label">星区列表</div>
          <div className="ed-nation-list">
            {regionList.map((r: RegionRecord) => {
              const sel = r.region_id === selectedRegionId
              return (
                <div key={r.region_id} onClick={() => setSelectedRegionId(sel ? null : r.region_id)} className="ed-filter-row" data-selected={sel}>
                  <input type="color" value={r.color || '#f87171'} onClick={e => e.stopPropagation()} onChange={e => updateRegion(r.region_id, { color: e.target.value })} className="ed-color-picker" />
                  <span className="ed-option-title" data-selected={sel}>{r.name}</span>
                  <span className="ed-vertex-count">{(r.vertices || []).length}点</span>
                  <button
                    title="重命名星区"
                    onClick={e => {
                      e.stopPropagation()
                      const name = prompt('星区名称：', r.name)?.trim()
                      if (!name || name === r.name) return
                      // 只改显示名，region_id 不变，航区/航道/世界的引用不受影响
                      updateRegion(r.region_id, { name })
                    }}
                    className="ed-rename-region"
                  >✎</button>
                </div>
              )
            })}
            {!regionList.length && <div className="ed-regions-empty">该国家下暂无星区</div>}
          </div>
          <div className="ed-region-actions">
            <button onClick={handleNewRegion} className="draw-action draw-new">+ 新建星区</button>
            <button onClick={handleUndoRegion} disabled={!selectedRegionId || !(regionList.find((r: RegionRecord) => r.region_id === selectedRegionId)?.vertices || []).length} className="draw-action draw-undo">↩ 撤销上一点</button>
            <button onClick={handleDeleteRegion} disabled={!selectedRegionId} className="draw-action draw-delete">✕ 删除选中</button>
          </div>
          {selectedRegionId && <div className="ed-selected-region">已选中：{regionList.find((r: RegionRecord) => r.region_id === selectedRegionId)?.name}</div>}
        </div>
      </div>
    </div>
  )
}

export default RegionPopup
