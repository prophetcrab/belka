/** 编辑器各面板共用的小部件与按钮样式 */

function VertBox({ name, count, vertices }: { name: string; count: number; vertices: [number, number][]; color: string }) {
  return (
    <div style={{ background: 'rgba(4,14,22,0.65)', backdropFilter: 'blur(12px)', border: '1px solid rgba(180,210,240,0.12)', borderRadius: 8, padding: '10px 14px', fontSize: 13, fontFamily: 'Consolas, monospace', color: 'rgba(200, 220, 240, 0.76)', lineHeight: 1.8, letterSpacing: '0.03em', maxHeight: 220, overflow: 'auto', minWidth: 200 }}>
      <div style={{ fontSize: 11, color: 'rgba(60, 160, 255, 0.76)', marginBottom: 6, letterSpacing: '0.1em', fontWeight: 600 }}>{name} · {count}顶点</div>
      {vertices.map((v, i) => <div key={i} style={{ color: i === vertices.length - 1 ? 'rgba(255,255,255,0.75)' : undefined }}>[{v[0].toFixed(2)}, {v[1].toFixed(2)}]</div>)}
    </div>
  )
}

function HelpBox() {
  return (
    <div style={{ background: 'rgba(4,14,22,0.8)', backdropFilter: 'blur(10px)', border: '1px solid rgba(180,210,240,0.1)', borderRadius: 8, padding: '8px 12px', fontSize: 11, lineHeight: 1.9, color: 'rgba(140, 190, 210, 0.66)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
      <div style={{ fontSize: 10, color: 'rgba(60, 160, 255, 0.66)', marginBottom: 2, letterSpacing: '0.1em', fontWeight: 600 }}>绘制说明</div>
      点击星图 → 放置顶点<br />撤销按钮 → 移除上一点<br />左键拖拽 → 平移<br />滚轮 → 缩放
    </div>
  )
}

function btnSm(color: string, disabled?: boolean): React.CSSProperties {
  return { flex: 1, padding: '7px 8px', borderRadius: 6, cursor: disabled ? 'default' : 'pointer', border: `1px solid ${color}35`, background: `${color}0c`, color: disabled ? 'rgba(255,255,255,0.15)' : color, fontSize: 11, letterSpacing: '0.05em', textAlign: 'center' as const, fontWeight: 500, opacity: disabled ? 0.4 : 1, transition: 'all 0.15s' }
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.08em', fontWeight: 600 }}>{label}</span>
      {children}
    </div>
  )
}

export { VertBox, HelpBox, btnSm, FieldRow }
