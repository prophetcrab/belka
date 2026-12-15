import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import './detail.css'

export interface PanelProps {
  anchor: RefObject<HTMLDivElement | null>
  onClose: () => void
}

export default function DetailFrame({ anchor, title, headerActions, onClose, onEscape = onClose, children }: PanelProps & {
  title: string
  headerActions?: ReactNode
  onEscape?: () => void
  children: ReactNode
}) {
  const close = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement
    close.current?.focus({ preventScroll: true })
    return () => {
      if (document.activeElement === document.body && opener instanceof HTMLElement) {
        opener.focus({ preventScroll: true })
      }
    }
  }, [])

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      event.stopPropagation()
      onEscape()
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [onEscape])

  return (
    <div className="detail-stage" ref={anchor}>
      <section className="detail-face" aria-labelledby="detail-title">
        <header className="detail-header">
          <h2 id="detail-title">{title}</h2>
          {headerActions}
          <button ref={close} className="detail-close" aria-label="关闭详情" onClick={onClose}>✕</button>
        </header>
        <div className="detail-body">{children}</div>
      </section>
    </div>
  )
}
