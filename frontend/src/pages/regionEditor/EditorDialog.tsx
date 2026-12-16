import { useEffect, useRef, type ReactNode } from 'react'
import './dialog.css'

export default function EditorDialog({ onClose, onSave, title, children }: {
  onClose: () => void
  onSave: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className="editor-backdrop" aria-label={title}
      onCancel={e => { e.preventDefault(); onClose() }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="editor-dialog">
        <div className="editor-glass">
          <div className="editor-reflection" />
          <form className="editor-dialog-body" onSubmit={event => { event.preventDefault(); onSave() }}>
            {children}
          </form>
        </div>
      </div>
    </dialog>
  )
}
