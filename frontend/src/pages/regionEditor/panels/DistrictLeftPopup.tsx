import type { Nation } from '../types'

function DistrictLeftPopup({ nations, distNationId, distRegionList, distRegionId, setDistNationId, setDistRegionId, setSelectedDistIdx }: any) {
  const B = 'rgba(60,160,255,0.12)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 选择国家 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择国家</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 100, overflow: 'auto' }}>
            {nations.map((n: Nation) => {
              const sel = n.nation_id === distNationId
              return <div key={n.nation_id} onClick={() => { setDistNationId(n.nation_id); setDistRegionId(''); setSelectedDistIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{n.name}</div>
            })}
          </div>
        </div>
      </div>
      {/* 选择星区 */}
      <div style={{ perspective: '600px' }}>
        <div style={{ background: 'rgba(8,20,32,0.68)', backdropFilter: 'blur(16px)', border: `1px solid ${B}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotateX(2deg) translateY(-2px)' }}>
          <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', letterSpacing: '0.1em', fontWeight: 600, marginBottom: 2 }}>选择星区</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 150, overflow: 'auto' }}>
            {distRegionList.map((r: any) => {
              const sel = r.region_id === distRegionId
              return <div key={r.region_id} onClick={() => { setDistRegionId(r.region_id); setSelectedDistIdx(null) }} style={{ padding: '7px 10px', borderRadius: 6, cursor: 'pointer', border: sel ? '1px solid rgba(60,160,255,0.25)' : '1px solid rgba(60,160,255,0.05)', background: sel ? 'rgba(60,160,255,0.05)' : 'rgba(255,255,255,0.015)', color: sel ? 'rgba(210,225,240,0.8)' : 'rgba(180,200,220,0.4)', fontSize: 12, fontWeight: sel ? 500 : 400, transition: 'all 0.15s', userSelect: 'none' }}>{r.name}</div>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DistrictLeftPopup
