import { useLayoutEffect, useState, type RefObject } from 'react'

type Size = { width: number; height: number }

// 取布局尺寸，避免面板的透视变换影响投影。隐藏时保留上一次有效尺寸。
export function useElementSize(ref: RefObject<Element | null>, initial: Size = { width: 0, height: 0 }) {
  const [size, setSize] = useState(initial)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize({ width, height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return size
}
