import { BASE, CYAN, LINE, TICKS } from './theme'

/** 3D 玻璃板：厚度层 + 玻璃面 + 四角刻线，内容层保持可命中。
 *
 *  命中测试注意：Chromium 对「同一元素上复合的 rotateX+rotateY」命中测试会错位，
 *  导致面板顶部出现点击盲区。因此把两轴拆到两层嵌套元素上（外层 rotateX、
 *  内层 rotateY），各只含单一旋转 —— 实测命中恢复正常，观感不变。 */
function GlassPanel({ refX, refY, angleY, style, children }: {
  refX: React.Ref<HTMLDivElement>
  refY: React.Ref<HTMLDivElement>
  angleY: number
  style: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <div
      ref={refX}
      style={{ position: 'relative', transform: `rotateX(${BASE.x}deg)`, willChange: 'transform', ...style }}
    >
      <div
        ref={refY}
        style={{ position: 'relative', height: '100%', transform: `rotateY(${angleY}deg)`, willChange: 'transform' }}
      >
        <Decorations />
        {/* 内容层（不带 Z 变换，保证可命中） */}
        <div style={{ position: 'relative', height: '100%' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

/** 玻璃板的纯装饰层（全部 pointer-events:none） */
function Decorations() {
  return (
    <>
      {/* 厚度层：只留一圈边缘感，避免整体叠成一坨实色 */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 6,
        background: 'linear-gradient(160deg, rgba(10,24,38,0.34), rgba(5,14,24,0.28))',
        border: `1px solid rgba(${LINE},0.12)`,
        transform: 'translate(5px, 6px)',
        pointerEvents: 'none',
      }} />

      {/* 玻璃面 */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 6,
        background: 'linear-gradient(152deg, rgba(30,64,90,0.18) 0%, rgba(16,40,60,0.2) 58%, rgba(11,28,46,0.24) 100%)',
        backdropFilter: 'blur(14px) saturate(1.16)',
        WebkitBackdropFilter: 'blur(14px) saturate(1.16)',
        border: `1px solid rgba(${LINE},0.28)`,
        boxShadow: `
          inset 0 1px 0 rgba(${LINE},0.32),
          inset 0 -1px 0 rgba(0,0,0,0.22),
          0 26px 60px -30px rgba(0,0,0,0.8),
          0 0 70px -28px rgba(${CYAN},0.32)
        `,
        pointerEvents: 'none',
      }} />

      {/* 左缘厚度棱 */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0, width: 2,
        background: `linear-gradient(180deg, rgba(${LINE},0.26), rgba(${LINE},0.05))`,
        pointerEvents: 'none',
      }} />

      {/* 顶面高光 */}
      <div style={{
        position: 'absolute', top: 0, left: '12%', right: '12%', height: 1,
        background: `linear-gradient(90deg, transparent, rgba(${LINE},0.5), transparent)`,
        pointerEvents: 'none',
      }} />

      {/* 四角刻线 */}
      {TICKS.map((c, i) => (
        <span key={i} style={{
          position: 'absolute', width: 13, height: 13,
          top: c.top, left: c.left, right: c.right, bottom: c.bottom,
          borderTop: c.bt ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderBottom: c.bb ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderLeft: c.bl ? `1px solid rgba(${CYAN},0.45)` : undefined,
          borderRight: c.br ? `1px solid rgba(${CYAN},0.45)` : undefined,
          pointerEvents: 'none',
        }} />
      ))}
    </>
  )
}

export default GlassPanel
