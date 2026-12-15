import './returnButton.css'

/** 返回按钮（玻璃面板风格） */
function ReturnButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="absolute top-5 left-5 z-20 cursor-pointer return-button-root"
    >
      {/* 外发光 */}
      <div className="return-button-glow" />

      <div className="return-button-face">
        {/* 内描边 */}
        <div className="return-button-rim" />

        {/* 顶部反光 */}
        <div className="return-button-reflection" />

        {/* 箭头图标 */}
        <span className="return-button-arrow">
          ◂
        </span>

        {/* 文字 */}
        <span className="return-button-label">
          返回
        </span>
      </div>
    </button>
  )
}

export default ReturnButton
