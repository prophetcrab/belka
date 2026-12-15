/** 编辑器各面板共用的小部件 */

function VertBox({ name, vertices }: { name: string; vertices: [number, number][] }) {
  return (
    <div className="ed-vertices">
      <div className="ed-vertices-title">{name} · {vertices.length}顶点</div>
      {vertices.map((v, i) => <div key={i}>[{v[0].toFixed(2)}, {v[1].toFixed(2)}]</div>)}
    </div>
  )
}

function HelpBox({ spatial }: { spatial: boolean }) {
  return (
    <div className="ed-help">
      <div className="ed-help-title">{spatial ? '航区查看' : '绘制说明'}</div>
      {spatial ? <>点击空间块 → 选中航区<br />右键拖拽 → 旋转</> : <>点击星图 → 放置顶点<br />撤销按钮 → 移除上一点</>}
      <br />左键拖拽 → 平移<br />滚轮 → 缩放
    </div>
  )
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ed-tight-stack">
      <span className="ed-input-caption">{label}</span>
      {children}
    </div>
  )
}

export { VertBox, HelpBox, FieldRow }
