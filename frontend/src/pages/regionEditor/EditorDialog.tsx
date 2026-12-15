import type { ReactNode } from 'react'
import './dialog.css'

export default function EditorDialog({ onClose, children }: {
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="editor-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="editor-dialog">
        <div className="editor-glass">
          <div className="editor-reflection" />
          <div className="editor-dialog-body">{children}</div>
        </div>
      </div>
    </div>
  )
}
