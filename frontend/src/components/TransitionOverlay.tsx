/** 页面跳转复合转场 —— 斜切光幕扫屏 + 流光速度线 + 中心符环，用于大书库等整页跳转 */
export default function TransitionOverlay({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, pointerEvents: 'auto' }}>
      <style>{`
        @keyframes toFadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes toFadeOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes toWipe {
          from { transform: translateX(-130%) skewX(-14deg); }
          to   { transform: translateX(0) skewX(-14deg); }
        }
        @keyframes toFlash { from { opacity: 0; } 55% { opacity: 0.85; } to { opacity: 0.25; } }
        @keyframes toStreak {
          from { transform: translateX(-60vw) scaleX(0.4); opacity: 0; }
          30%  { opacity: 1; }
          to   { transform: translateX(120vw) scaleX(1); opacity: 0; }
        }
        @keyframes toRune {
          from { opacity: 0; transform: scale(0.55) rotate(-10deg); }
          45%  { opacity: 1; transform: scale(1.06) rotate(0deg); }
          to   { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        @keyframes toRingSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .to-overlay {
          animation: toFadeIn 0.5s ease forwards, toFadeOut 0.45s 1.05s ease forwards;
        }
        .to-wipe {
          animation: toWipe 0.55s cubic-bezier(0.7, 0, 0.3, 1) both;
        }
        .to-flash {
          animation: toFlash 1.2s ease both;
        }
        .to-streak {
          animation: toStreak 0.9s cubic-bezier(0.6, 0, 0.4, 1) both;
        }
        .to-rune {
          animation: toRune 0.8s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
        }
        .to-ring {
          animation: toRingSpin 2.4s linear infinite;
        }
      `}</style>

      <div className="to-overlay" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {/* 底层：斜切暗幕扫屏 */}
        <div className="to-wipe" style={{
          position: 'absolute', inset: '-5% -20%',
          background: 'linear-gradient(105deg, rgba(2,10,18,0) 0%, rgba(2,10,18,0.96) 22%, #020810 60%)',
        }} />

        {/* 中层：青色闪光 */}
        <div className="to-flash" style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 50% 50%, rgba(6,182,212,0.35), rgba(2,8,16,0.9) 70%)',
        }} />

        {/* 流光速度线 */}
        {[18, 42, 68, 86].map((top, i) => (
          <div key={i} className="to-streak" style={{
            position: 'absolute', top: `${top}%`, left: 0, width: '34vw', height: 2,
            background: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.9), transparent)',
            animationDelay: `${0.12 + i * 0.09}s`,
            boxShadow: '0 0 12px rgba(6,182,212,0.6)',
          }} />
        ))}

        {/* 中心符环 + 字 */}
        <div className="to-rune" style={{
          position: 'absolute', left: '50%', top: '50%',
          width: 190, height: 190, marginLeft: -95, marginTop: -95,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div className="to-ring" style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            border: '1.5px dashed rgba(103,232,249,0.7)',
            boxShadow: '0 0 30px rgba(6,182,212,0.35), inset 0 0 24px rgba(6,182,212,0.2)',
          }} />
          <div style={{
            position: 'absolute', inset: 14, borderRadius: '50%',
            border: '1px solid rgba(6,182,212,0.45)',
          }} />
          <span style={{
            fontSize: 64, color: '#a5f3fc', letterSpacing: '0.1em',
            textShadow: '0 0 24px rgba(6,182,212,0.7), 0 0 60px rgba(6,182,212,0.35)',
          }}>
            书
          </span>
        </div>
      </div>
    </div>
  )
}
