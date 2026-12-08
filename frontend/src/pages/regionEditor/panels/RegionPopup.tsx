import { B } from '../constants'
import type { Nation } from '../types'
import { btnSm } from './shared'

function RegionPopup({ nations, regionNationId, regionList, selectedRegionId, setRegionNationId, setSelectedRegionId, setRegionList, handleNewRegion, handleUndoRegion, handleDeleteRegion }: any) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 选择国家 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择国家</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 100, overflow: 'auto' }}>
            {nations.map((n: Nation) => {
              const sel = n.nation_id === regionNationId
              return <div key={n.nation_id} onClick={() => { setRegionNationId(n.nation_id); setSelectedRegionId(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 星区列表 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)', boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>星区列表</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflow: 'auto' }}>
            {regionList.map((r: any) => {
              const sel = r.region_id === selectedRegionId
              return (
                <div key={r.region_id} onClick={() => setSelectedRegionId(sel ? null : r.region_id)} style={{ padding: '10px 12px', borderRadius: 7, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s', userSelect: 'none' }}>
                  <input type="color" value={r.color || '#f87171'} onClick={e => e.stopPropagation()} onChange={e => { const color = e.target.value; fetch(`/api/regions/${r.region_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ color }) }).catch(() => {}); setRegionList((prev: any[]) => prev.map(x => x.region_id === r.region_id ? { ...x, color } : x)) }} style={{ width: 18, height: 18, borderRadius: 4, border: '1px solid rgba(60,160,255,0.12)', cursor: 'pointer', padding: 0, background: 'transparent' }} />
                  <span style={{ fontSize: 13, color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.5)', fontWeight: sel ? 600 : 400, flex: 1 }}>{r.name}</span>
                  <span style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.55)' }}>{(r.vertices || []).length}点</span>
                  <button
                    title="重命名星区"
                    onClick={e => {
                      e.stopPropagation()
                      const name = prompt('星区名称：', r.name)?.trim()
                      if (!name || name === r.name) return
                      // 只改显示名，region_id 不变，航区/航道/世界的引用不受影响
                      fetch(`/api/regions/${r.region_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
                        .then(res => res.json())
                        .then(() => setRegionList((prev: any[]) => prev.map(x => x.region_id === r.region_id ? { ...x, name } : x)))
                        .catch(() => {})
                    }}
                    style={{ width: 20, height: 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 5, border: '1px solid rgba(60,160,255,0.16)', background: 'rgba(60,160,255,0.05)', color: 'rgba(120,190,255,0.8)', fontSize: 11, cursor: 'pointer', padding: 0, lineHeight: 1 }}
                  >✎</button>
                </div>
              )
            })}
            {!regionList.length && <div style={{ fontSize: 12, color: 'rgba(60, 160, 255, 0.55)', textAlign: 'center', padding: 12, fontStyle: 'italic' }}>该国家下暂无星区</div>}
          </div>
          <div style={{ display: 'flex', gap: 4, paddingTop: 4, borderTop: '1px solid rgba(180,210,240,0.08)' }}>
            <button onClick={handleNewRegion} style={btnSm('rgba(60,160,255,0.6)')}>+ 新建星区</button>
            <button onClick={handleUndoRegion} disabled={!selectedRegionId || !(regionList.find((r: any) => r.region_id === selectedRegionId)?.vertices || []).length} style={btnSm('#fbbf24', !selectedRegionId || !(regionList.find((r: any) => r.region_id === selectedRegionId)?.vertices || []).length)}>↩ 撤销上一点</button>
            <button onClick={handleDeleteRegion} disabled={!selectedRegionId} style={btnSm('#f87171', !selectedRegionId)}>✕ 删除选中</button>
          </div>
          {selectedRegionId && <div style={{ fontSize: 10, color: 'rgba(180, 210, 240, 0.66)', letterSpacing: '0.06em', textAlign: 'center' }}>已选中：{regionList.find((r: any) => r.region_id === selectedRegionId)?.name}</div>}
        </div>
      </div>
    </div>
  )
}

export default RegionPopup
