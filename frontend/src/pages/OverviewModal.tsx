import { useState, useEffect } from 'react'

interface Overview {
  id: number
  title: string
  content: string | null
}

function ListCard({ item, active, onClick }: {
  item: Overview; active: boolean; onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      className="cursor-pointer transition-all duration-300 rounded-lg py-3 flex-shrink-0"
      style={{
        paddingLeft: 20, paddingRight: 16,
        background: active ? 'rgba(6,182,212,0.14)' : hovered ? 'rgba(6,182,212,0.06)' : 'rgba(6,182,212,0.02)',
        border: active ? '1px solid rgba(6,182,212,0.4)' : hovered ? '1px solid rgba(6,182,212,0.18)' : '1px solid rgba(6,182,212,0.06)',
        boxShadow: active ? '0 0 20px -8px rgba(6,182,212,0.25)' : 'none',
        transform: hovered ? 'translateX(3px)' : 'none',
      }}
    >
      <span className="block truncate" style={{
        fontSize: 18, letterSpacing: '0.04em',
        color: active ? 'rgba(220,242,255,0.92)' : 'rgba(170,200,220,0.55)',
        textShadow: active ? '0 0 10px rgba(6,182,212,0.2)' : 'none',
      }}>{item.title}</span>
    </div>
  )
}

export default function OverviewModal({ onClose, endpoint = '/api/overviews' }: { onClose: () => void; endpoint?: string }) {
  const [items, setItems] = useState<Overview[]>([])
  const [selected, setSelected] = useState<Overview | null>(null)

  useEffect(() => {
    fetch(endpoint).then(r => r.json()).then(j => {
      if (j.code === 200 && j.data) {
        setItems(j.data)
        if (j.data.length > 0) setSelected(j.data[0])
      }
    }).catch(e => console.error('Overview API:', e))
  }, [endpoint])
  const [leftHovered, setLeftHovered] = useState(false)
  const [rightHovered, setRightHovered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [contentKey, setContentKey] = useState(0)

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 350)
  }

  const handleSelect = (item: Overview) => {
    if (item.id !== selected?.id) {
      setSelected(item)
      setContentKey(k => k + 1)
    }
  }

  /** rotY 恒定不变（悬停只缩放），避免悬停时旋转角变化导致面板边缘在光标下振荡、点击/滚轮落空 */
  const panelStyle = (hovered: boolean, rotY: number): React.CSSProperties => ({
    width: '100%', height: '100%', borderRadius: 14, position: 'relative',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
    border: hovered ? '1px solid rgba(6,182,212,0.45)' : '1px solid rgba(6,182,212,0.22)',
    background: hovered ? 'rgba(0,22,34,0.35)' : 'rgba(4,14,22,0.28)',
    backdropFilter: 'blur(10px)',
    boxShadow: hovered
      ? '0 0 70px -20px rgba(6,182,212,0.3), 0 20px 60px -20px rgba(0,0,0,0.6)'
      : '0 0 50px -20px rgba(6,182,212,0.15), 0 20px 60px -20px rgba(0,0,0,0.6)',
    transition: 'all 0.5s ease',
    transform: `rotateY(${rotY}deg) scale(${hovered ? 1.01 : 1})`,
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center gap-6"
      style={{ background: 'rgba(2,6,14,0.8)', backdropFilter: 'blur(6px)', animation: closing ? 'fadeOut 0.35s ease forwards' : 'fadeIn 0.35s ease' }}
      onClick={e => { if (e.target === e.currentTarget) handleClose() }}
    >
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes fadeOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        @keyframes modalDown {
          from { opacity: 0; transform: translateY(-60px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalUp {
          from { opacity: 1; transform: translateY(0); }
          to   { opacity: 0; transform: translateY(-60px); }
        }
        @keyframes textIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      {/* ====== 左侧目录 ====== */}
      {/* 层级说明：动画层与透视层分开；perspective 必须是倾斜面板的直接父级。
          不要加 transformStyle: preserve-3d —— 它会让 Chromium 对 3D 后代的命中测试错位，产生点击/滚轮盲区 */}
      <div style={{ width: 300, height: '64%', maxHeight: 560, animation: closing ? 'modalUp 0.35s ease forwards' : 'modalDown 0.45s ease both' }}>
        <div style={{ width: '100%', height: '100%', perspective: '1400px', perspectiveOrigin: 'right center' }}>
          <div style={{ position: 'absolute', inset: -5, borderRadius: 20, background: leftHovered ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)', filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease' }} />
          <div onMouseEnter={() => setLeftHovered(true)} onMouseLeave={() => setLeftHovered(false)}
            style={panelStyle(leftHovered, 10)}>
            {/* 描边线 —— 在面板内、内容区外 */}
            <div style={{ position: 'absolute', inset: 3, borderRadius: 11, pointerEvents: 'none', border: '1px solid rgba(6,182,212,0.4)', boxShadow: '0 0 16px -4px rgba(6,182,212,0.3)', zIndex: 5 }} />
            <div style={{ position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 6, background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.3), transparent)', pointerEvents: 'none' }} />

            {/* 内容 —— 远离描边线 */}
            <div className="relative z-10 flex-1 flex flex-col gap-1.5" style={{ padding: 20, paddingTop: 22, overflow: 'hidden' }}>
              <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col gap-1.5 pr-1" style={{ paddingBottom: 20 }}>
                {items.map(item => (
                  <ListCard key={item.id} item={item} active={selected?.id === item.id} onClick={() => handleSelect(item)} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====== 右侧正文 ====== */}
      <div style={{ width: 520, height: '64%', maxHeight: 560, animation: closing ? 'modalUp 0.35s ease forwards' : 'modalDown 0.45s 0.12s ease both' }}>
        <div style={{ width: '100%', height: '100%', perspective: '1400px', perspectiveOrigin: 'left center' }}>
          <div style={{ position: 'absolute', inset: -5, borderRadius: 20, background: rightHovered ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.04)', filter: 'blur(14px)', pointerEvents: 'none', transition: 'all 0.5s ease' }} />
          <div onMouseEnter={() => setRightHovered(true)} onMouseLeave={() => setRightHovered(false)}
            style={panelStyle(rightHovered, -10)}>
            {/* 描边线 */}
            <div style={{ position: 'absolute', inset: 3, borderRadius: 11, pointerEvents: 'none', border: '1px solid rgba(6,182,212,0.4)', boxShadow: '0 0 16px -4px rgba(6,182,212,0.3)', zIndex: 5 }} />
            <div style={{ position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 6, background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.3), transparent)', pointerEvents: 'none' }} />

            {/* 内容 */}
            <div className="relative z-10 flex-1" style={{ padding: 20, paddingTop: 22, overflow: 'hidden' }}>
              <div key={selected?.id ?? 'empty'} className="h-full overflow-y-auto overflow-x-hidden pr-1" style={{ paddingBottom: 20 }}>
                {selected ? (
                  <div key={contentKey} className="leading-[2.2] tracking-wider whitespace-pre-line"
                    style={{ fontSize: 19, color: 'rgba(195, 218, 240, 0.88)', wordBreak: 'break-word', animation: 'textIn 0.35s ease both' }}>
                    {selected.content}
                  </div>
                ) : (
                  <div className="mt-24 text-center" style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.35)' }}>暂无数据</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
