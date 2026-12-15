import EditorDialog from '../EditorDialog'

function WaypointEditPopup({ routeName, regionId: _regionId, idx, pos, onClose }: { routeName: string; regionId: string; idx: number; pos: [number, number]; onClose: () => void }) {
  const wptName = `${routeName}·#${idx + 1}`

  return (
    <EditorDialog variant="waypoint" onClose={onClose}>
      {/* 标题栏 */}
      <div className="ed-dialog-header">
        <div className="ed-waypoint-title">航道关键点</div>
        <span className="ed-subtitle">— {wptName}</span>
        <div className="ed-grow" />
        <button onClick={onClose} className="ed-cancel">关闭</button>
      </div>

      {/* 基本信息 */}
      <div className="ed-waypoint-card">
        <div className="ed-waypoint-heading">坐标信息</div>
        <div className="ed-coordinates">
          <div className="ed-tight-stack">
            <span className="ed-coord-label">X</span>
            <span className="ed-coord-value">{pos[0].toFixed(2)}</span>
          </div>
          <div className="ed-tight-stack">
            <span className="ed-coord-label">Z</span>
            <span className="ed-coord-value">{pos[1].toFixed(2)}</span>
          </div>
          <div className="ed-tight-stack">
            <span className="ed-coord-label">序号</span>
            <span className="ed-coord-value">#{idx + 1} / 所属 {routeName}</span>
          </div>
        </div>
      </div>

      {/* 编辑内容 —— 待定 */}
      <div className="ed-waypoint-notes">
        编辑内容待定...
      </div>
    </EditorDialog>
  )
}

export default WaypointEditPopup
