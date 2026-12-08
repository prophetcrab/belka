import { B, BH, glow } from '../constants'
import type { Nation } from '../types'
import { btnSm } from './shared'

function NationPopup({ nations, selectedNationId, nationColor, setSelectedNationId, setNations, handleNewNation, handleUndoNat, handleDeleteNat }: any) {
  return (
    <div style={{ perspective: '600px' }}>
      <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: `${glow}, 0 4px 24px rgba(0,0,0,0.3)` }}>
        <div style={{ fontSize: 13, color: nationColor, letterSpacing: '0.1em', fontWeight: 600, textAlign: 'center' }}>国家列表</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflow: 'auto' }}>
          {nations.map((n: Nation) => {
            const sel = n.nation_id === selectedNationId
            return (
              <div key={n.nation_id} onClick={() => setSelectedNationId(sel ? null : n.nation_id)} style={{ padding: '10px 12px', borderRadius: 7, cursor: 'pointer', border: sel ? `1px solid ${BH}` : `1px solid rgba(60,160,255,0.06)`, background: sel ? 'rgba(60,160,255,0.06)' : 'rgba(255,255,255,0.015)', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s', userSelect: 'none' }}>
                <input type="color" value={n.color} onClick={e => e.stopPropagation()} onChange={e => setNations((prev: Nation[]) => prev.map(x => x.nation_id === n.nation_id ? { ...x, color: e.target.value } : x))} style={{ width: 18, height: 18, borderRadius: 4, border: '1px solid rgba(60,160,255,0.12)', cursor: 'pointer', padding: 0, background: 'transparent' }} />
                <span style={{ fontSize: 13, color: sel ? '#e0ecf8' : 'rgba(200,215,230,0.55)', fontWeight: sel ? 600 : 400, flex: 1 }}>{n.name}</span>
                <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)' }}>{n.vertices.length}点</span>
              </div>
            )
          })}
          {!nations.length && <div style={{ fontSize: 13, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 16, fontStyle: 'italic' }}>暂无国家，点击下方「新建国家」</div>}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={handleNewNation} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建国家</button>
          <button onClick={handleUndoNat} disabled={!nations.find((n: Nation) => n.nation_id === selectedNationId)?.vertices.length} style={btnSm('#fbbf24', !nations.find((n: Nation) => n.nation_id === selectedNationId)?.vertices.length)}>↩ 撤销上一点</button>
          <button onClick={handleDeleteNat} disabled={!selectedNationId} style={btnSm('#f87171', !selectedNationId)}>✕ 删除选中</button>
        </div>
      </div>
    </div>
  )
}

export default NationPopup
