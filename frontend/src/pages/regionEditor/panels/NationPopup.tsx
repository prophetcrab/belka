import type { RegionEditor } from '../useRegionEditor'
import type { Nation } from '../../../types/map'

function NationPopup({
  nations, selectedNationId, nationColor, setSelectedNationId, setNations,
  handleNewNation, handleUndoNat, handleDeleteNat,
}: RegionEditor['nationPanel']) {
  return (
    <div className="ed-perspective">
      <div className="ed-nation-filter">
        <div className="ed-nation-title" style={{ color: nationColor }}>国家列表</div>
        <div className="ed-nation-list">
          {nations.map((n: Nation) => {
            const sel = n.nation_id === selectedNationId
            return (
              <div key={n.nation_id} onClick={() => setSelectedNationId(sel ? null : n.nation_id)} className="ed-filter-row" data-selected={sel}>
                <input type="color" value={n.color} onClick={e => e.stopPropagation()} onChange={e => setNations((prev: Nation[]) => prev.map(x => x.nation_id === n.nation_id ? { ...x, color: e.target.value } : x))} className="ed-color-picker" />
                <span className="ed-option-title" data-selected={sel}>{n.name}</span>
                <span className="ed-vertex-count">{n.vertices.length}点</span>
              </div>
            )
          })}
          {!nations.length && <div className="ed-nations-empty">暂无国家，点击下方「新建国家」</div>}
        </div>
        <div className="ed-nation-actions">
          <button onClick={handleNewNation} className="draw-action draw-new">+ 新建国家</button>
          <button onClick={handleUndoNat} disabled={!nations.find((n: Nation) => n.nation_id === selectedNationId)?.vertices.length} className="draw-action draw-undo">↩ 撤销上一点</button>
          <button onClick={handleDeleteNat} disabled={!selectedNationId} className="draw-action draw-delete">✕ 删除选中</button>
        </div>
      </div>
    </div>
  )
}

export default NationPopup
