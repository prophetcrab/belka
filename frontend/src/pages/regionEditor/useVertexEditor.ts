import { useState } from 'react'
import { changePoint, linkBorders, record, travel, type Borders, type History, type Point } from './geometry'

export function useVertexEditor(vertices: Point[], borders: Borders, onChange: (points: Point[], borders: Borders) => void) {
  const [linked, setLinked] = useState(false)
  const [history, setHistory] = useState<History>({ past: [], future: [] })
  const [index, select] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [snap, setSnap] = useState(false)

  function reset(draw = false) {
    setHistory({ past: [], future: [] })
    select(null)
    setAdding(draw)
    setLinked(false)
  }

  function commit(next: Point[], at: number) {
    if (vertices !== next) {
      setHistory(record(history, { vertices, index, borders }))
      onChange(next, linked ? linkBorders(borders, vertices, next, at) : borders)
    }
    select(next.length ? Math.min(at, next.length - 1) : null)
  }

  function undo(redo = false) {
    const step = travel(history, { vertices, index, borders }, redo)
    if (!step) return
    setHistory(step.history)
    onChange(step.next.vertices, step.next.borders)
    select(step.next.index)
  }

  function insert(point: Point, at = vertices.length) {
    const next = vertices.slice()
    next.splice(at, 0, point)
    commit(next, at)
  }

  function move(at: number, point: Point) {
    commit(changePoint(vertices, at, point), at)
  }

  function remove() {
    if (index === null) return
    const next = vertices.filter((_, i) => i !== index)
    commit(next, index)
  }

  return {
    vertices, index, select, linked, setLinked, reset, insert, move, remove, adding, setAdding, snap, setSnap,
    undo, canUndo: !!history.past.length, canRedo: !!history.future.length,
  }
}

export type VertexEditor = ReturnType<typeof useVertexEditor>
