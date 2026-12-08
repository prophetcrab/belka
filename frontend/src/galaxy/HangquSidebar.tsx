import { useEffect, useState } from 'react'

function HangquItem({ name, note }: { name: string; note: string }) {
  const [h, setH] = useState(false)
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        borderRadius: 8, padding: '10px 14px', cursor: 'default',
        background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
        border: h ? '1px solid rgba(6,182,212,0.3)' : '1px solid rgba(6,182,212,0.08)',
        boxShadow: h ? '0 0 12px -4px rgba(6,182,212,0.2)' : 'none',
        transform: h ? 'translateX(3px)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <div style={{
        fontSize: 15, fontWeight: 500, letterSpacing: '0.04em',
        color: h ? '#e8f4ff' : 'rgba(220,240,255,0.85)',
        marginBottom: 2, transition: 'all 0.3s ease',
      }}>
        {name}
      </div>
      <div style={{ fontSize: 12, letterSpacing: '0.03em', color: 'rgba(6, 182, 212, 0.66)' }}>
        {note}
      </div>
    </div>
  )
}

/** 航区/航道 动态列表 */
function HangquList({ title }: { title: string }) {
  const [items, setItems] = useState<{ name: string; regionId: string }[]>([])

  useEffect(() => {
    const url = title === '航区' ? '/api/districts' : '/api/routes'
    fetch(url).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        const list: { name: string; regionId: string }[] = []
        for (const [regionId, regions] of Object.entries(j.data as Record<string, any[]>)) {
          for (const sr of regions) {
            list.push({ name: sr.name, regionId })
          }
        }
        setItems(list)
      }
    }).catch(() => setItems([]))
  }, [title])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map(item => (
        <HangquItem key={`${item.regionId}_${item.name}`} name={item.name} note={`所属星区: ${item.regionId}`} />
      ))}
    </div>
  )
}

/** 航区侧边栏 */
function HangquSidebar({ title, onClose }: { title: string; onClose: () => void }) {
  const [h, setH] = useState(false)
  return (
    <div
      className="pointer-events-auto flex-shrink-0"
      style={{
        width: 360, height: '78%', maxHeight: 720,
        perspective: '1600px', perspectiveOrigin: 'left center',
        animation: 'hangquIn 0.3s ease both',
        marginLeft: 12,
      }}
    >
      <style>{`
        @keyframes hangquIn {
          from { opacity: 0; transform: translateX(-40px) scale(0.94) rotateX(18deg) rotateY(-12deg); }
          to   { opacity: 1; transform: translateX(0) scale(1) rotateX(12deg) rotateY(-6deg); }
        }
      `}</style>
      <div
        onMouseEnter={() => setH(true)}
        onMouseLeave={() => setH(false)}
        style={{
          width: '100%', height: '100%',
          transform: h ? 'rotateX(6deg) rotateY(-4deg) scale(1.02)' : 'rotateX(12deg) rotateY(-6deg) scale(1)',
          transition: 'transform 0.5s ease',
          transformStyle: 'preserve-3d',
        }}
      >
        <div style={{
          position: 'absolute', inset: -5, borderRadius: 22,
          background: h ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)',
          filter: 'blur(12px)', pointerEvents: 'none', transition: 'all 0.4s ease',
        }} />
        <div style={{
          width: '100%', height: '100%', borderRadius: 16, position: 'relative',
          border: h ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.22)',
          background: `
            radial-gradient(ellipse at 30% 20%, rgba(6,30,48,0.2) 0%, transparent 60%),
            rgba(2,10,18,0.78)
          `,
          backdropFilter: 'blur(24px)',
          boxShadow: h
            ? '0 0 60px -16px rgba(6,182,212,0.3), 0 16px 40px -12px rgba(0,0,0,0.55)'
            : '0 0 40px -16px rgba(6,182,212,0.15), 0 12px 30px -10px rgba(0,0,0,0.5)',
          transition: 'all 0.5s ease',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', inset: 3, borderRadius: 13, pointerEvents: 'none',
            border: '1.5px solid rgba(6,182,212,0.5)',
            boxShadow: '0 0 20px -6px rgba(6,182,212,0.3)',
          }} />
          <div style={{
            position: 'absolute', inset: 7, borderRadius: 11, pointerEvents: 'none',
            border: '1px solid rgba(6,182,212,0.3)',
          }} />
          <div style={{
            position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
            background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.35), transparent)',
            pointerEvents: 'none',
          }} />

          <button
            onClick={onClose}
            className="absolute top-3 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all"
            style={{
              background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
              color: 'rgba(6, 182, 212, 0.76)', fontSize: 14,
            }}
          >
            ✕
          </button>

          <div className="relative z-10 h-full overflow-y-auto" style={{ padding: '48px 24px 24px' }}>
            <h2 style={{
              fontSize: 24, fontWeight: 700, letterSpacing: '0.08em',
              color: '#e8f4ff', marginBottom: 20,
              textShadow: '0 0 16px rgba(6,182,212,0.25)',
            }}>
              {title}
            </h2>
            <HangquList title={title} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default HangquSidebar
