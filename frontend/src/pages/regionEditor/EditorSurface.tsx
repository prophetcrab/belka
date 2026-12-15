import { useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { Canvas } from '@react-three/fiber'
import { LIGHT_YEARS_PER_UNIT } from '../../galaxy/starField'
import { EDITOR_FOV } from './constants'
import EditorCamera, { type CameraActions, type View } from './EditorCamera'
import { IconButton } from './EditorIcon'
import EditorScene from './EditorScene'
import { changePoint, hitTest, labelPoint, LIMIT, mapPoint, type Point } from './geometry'
import type { RegionEditor } from './useRegionEditor'

type Props = {
  editor: RegionEditor
  camera: RefObject<CameraActions | null>
  coords: RefObject<HTMLSpanElement | null>
}
type Gesture = {
  pointer: number
  start: Point
  hit: ReturnType<typeof hitTest>
  moved: boolean
}

function scaleBar(scale: number) {
  const max = 110 * LIGHT_YEARS_PER_UNIT / scale
  const unit = 10 ** Math.floor(Math.log10(max))
  const length = (max / unit >= 5 ? 5 : max / unit >= 2 ? 2 : 1) * unit
  return <div className="ed-scale" style={{ width: length * scale / LIGHT_YEARS_PER_UNIT }}>
    {length.toLocaleString()} 光年
  </div>
}

export default function EditorSurface({ editor, camera, coords }: Props) {
  const { points, selection, editing, inspect, tool, items } = editor
  const { vertices, index, snap, adding } = points
  const { nations, regions } = editor.data
  const overview = useMemo(() => [...nations, ...regions].flatMap(r => r.vertices), [nations, regions])
  const [view, setView] = useState<View>({ x: 0, z: 0, scale: 1, zoom: 100, flat: false })
  const [names, setNames] = useState(true)
  const [cursor, setCursor] = useState<Point | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const scene = useMemo(() => <EditorScene editor={editor} />, [editor])
  const closed = tool !== 'route'
  const area = editor.nested ? editor.parent?.vertices : undefined
  const showLabels = !editor.nested && !editing && view.flat && editor.layers[tool]
  const labels = useMemo(() => !showLabels || !names ? [] : items.filter(row => row.vertices.length >= 3)
    .map(row => ({ ...row, at: labelPoint(row.vertices) })), [items, showLabels, names])
  const visibleLabels = useMemo(() => {
    const visible: typeof labels = []
    for (const row of labels) {
      const overlaps = visible.some(prev =>
        Math.abs(prev.at[0] - row.at[0]) * view.scale < (row.name.length + prev.name.length) * 6.5 + 34 &&
        Math.abs(prev.at[1] - row.at[1]) * view.scale < 34)
      if (!overlaps) visible.push(row)
    }
    return visible
  }, [labels, view.scale])
  const interactive = view.flat && editing
  const project = ([x, z]: Point): Point => [view.x + x * view.scale, view.z + z * view.scale]
  const unproject = ([x, y]: Point): Point => [(x - view.x) / view.scale, (y - view.z) / view.scale]
  const screen = vertices.map(project)

  function cancel() {
    gesture.current = null
    setCursor(null)
  }

  useEffect(() => {
    cancel()
    if (coords.current) coords.current.textContent = inspect ? '三维视图' : 'X  —     Z  —'
  }, [selection?.id, tool, coords, inspect])

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !gesture.current) return
      event.preventDefault()
      cancel()
    }
    window.addEventListener('keydown', escape, true)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('blur', cancel)
    }
  }, [])

  function local(event: PointerEvent<HTMLDivElement>): Point {
    const box = event.currentTarget.getBoundingClientRect()
    return [event.clientX - box.left, event.clientY - box.top]
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) { cancel(); return }
    if (!interactive || event.button !== 0) return
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
    const start = local(event)
    const hit = editing ? hitTest(screen, start, closed) : undefined
    gesture.current = { pointer: event.pointerId, start, hit, moved: false }
    if (hit && !hit.projection) {
      // 只捕获手柄的拖动。空白区的平移、滚轮和双指缩放继续交给 OrbitControls。
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
      points.select(hit.index)
    }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!view.flat || !event.isPrimary) return
    const p = local(event)
    const g = gesture.current
    if (g && Math.hypot(p[0] - g.start[0], p[1] - g.start[1]) > 4) g.moved = true
    const raw = unproject(p)
    const [x, z] = editing && snap ? mapPoint(...raw, true) : raw
    if (coords.current) coords.current.textContent = 'X  ' + x.toFixed(2) + '    Z  ' + z.toFixed(2)
    if (interactive) setCursor(p)
  }

  function up(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || g.pointer !== event.pointerId || event.button !== 0) return
    cancel()
    if (!interactive) return
    const p = local(event)
    const moved = g.moved || Math.hypot(p[0] - g.start[0], p[1] - g.start[1]) > 4
    const [x, z] = unproject(p)
    if (g.hit && !g.hit.projection) {
      if (moved) points.move(g.hit.index, mapPoint(x, z, snap))
      return
    }
    if (moved || Math.max(Math.abs(x), Math.abs(z)) > LIMIT) return
    if (g.hit?.projection) points.insert(mapPoint(...unproject(g.hit.projection), snap), g.hit.index)
    else if (adding) points.insert(mapPoint(x, z, snap))
    else points.select(null)
  }

  const g = gesture.current
  const drag = g?.moved && g.hit && !g.hit.projection && screen[g.hit.index] ? g.hit.index : null
  const hit = editing && cursor && !g ? hitTest(screen, cursor, closed) : undefined
  const over = hit?.projection ?? cursor
  const inBounds = over && unproject(over).every(c => Math.abs(c) <= LIMIT)
  const preview = over && (drag !== null || inBounds) ? project(mapPoint(...unproject(over), snap)) : null
  const path = drag !== null && preview ? changePoint(screen, drag, preview) : screen
  const last = path[path.length - 1]
  const highlight = drag ?? (hit && !hit.projection ? hit.index : index)
  const showNext = preview && !g && (hit?.projection || (!hit && adding))
  const pointer = drag !== null ? 'grabbing' : hit && !hit.projection ? 'move'
    : interactive && (adding || hit?.projection) ? cursor && !inBounds ? 'not-allowed' : 'crosshair' : 'grab'

  return (
    <>
      <div className="ed-surface" style={{ cursor: pointer }}
        onPointerDownCapture={down} onPointerMoveCapture={move} onPointerUpCapture={up}
        onPointerCancel={cancel} onPointerLeave={() => {
          if (!gesture.current) setCursor(null)
          if (coords.current && !inspect) coords.current.textContent = 'X  —     Z  —'
        }}>
        <Canvas camera={{ position: [0, 20, .01], fov: EDITOR_FOV }} gl={{ antialias: true, alpha: false }}>
          {scene}
          <EditorCamera tool={tool} actions={camera} area={area} overview={overview} inspect={inspect} onView={setView} />
        </Canvas>
      </div>

      {view.flat && editing && selection && <svg className="ed-path" width="100%" height="100%">
        {snap && <Grid view={view} />}
        {path.length > 1 && <polyline
          points={(closed && path.length > 2 ? [...path, path[0]] : path).join(' ')}
          stroke={selection.color} strokeWidth="2.4" strokeLinejoin="round"
          fill={closed ? selection.color : 'none'} fillOpacity=".11" />}
        {showNext && last && !hit && <polyline strokeDasharray="5 5" stroke="#aff5ff" strokeWidth="1.5"
          fill="none" points={(closed && path.length > 1 ? [last, preview, path[0]] : [last, preview]).join(' ')} />}
        {path.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === highlight ? 5 : 3.5}
          fill={i === index ? '#84f5ff' : '#04121f'} stroke={points.linked && editor.sharedPoints[i] ? '#ffca7e' : i === highlight ? '#fff' : '#acf2ff'} strokeWidth="1.6" />)}
        {showNext && <g transform={'translate(' + preview + ')' }>
          <circle r="7" fill="#092837" stroke="#78e6ff" />
          <path d="M-4 0H4M0-4V4" stroke="#fff" strokeWidth="1.5" />
        </g>}
        {highlight !== null && path[highlight] && <g transform={'translate(' + path[highlight] + ')'}>
          <circle r="9" fill="none" stroke="#83f4ff" opacity=".75" />
          <rect x="9" y="-29" rx="4" width="38" height="21" fill="#103949" stroke="#70ced7" />
          <text x="28" y="-14" textAnchor="middle" fill="#deffff" fontSize="12">#{highlight + 1}</text>
        </g>}
      </svg>}

      {visibleLabels.map(row => {
        const [left, top] = project(row.at)
        return <button key={row.id} className="ed-map-name" onClick={() => editor.select(row.id)}
          style={{ left, top }}><i style={{ background: row.color }} />{row.name}</button>
      })}
      {view.flat && scaleBar(view.scale)}
      <div className="ed-view">
        {showLabels && <IconButton icon="label" title="显示名称" aria-pressed={names} onClick={() => setNames(!names)} />}
        <IconButton icon="fit" title={inspect ? '重置星区视角' : '查看全图'} onClick={() => camera.current?.reset()} />
        <div className="ed-zoom">
          <IconButton icon="plus" title="放大" onClick={() => camera.current?.zoom(1.35)} />
          <span>{view.zoom}%</span>
          <IconButton icon="minus" title="缩小" onClick={() => camera.current?.zoom(1 / 1.35)} />
        </div>
      </div>
    </>
  )
}

function Grid({ view }: { view: View }) {
  const size = view.scale * (view.scale < 100 ? .5 : .1)
  return <>
    <defs><pattern id="editor-grid" width={size} height={size} x={view.x} y={view.z} patternUnits="userSpaceOnUse">
      <path d={'M' + size + ',0H0V' + size} stroke="#8de8ff" opacity=".3" fill="none" />
    </pattern></defs>
    <rect x={view.x - LIMIT * view.scale} y={view.z - LIMIT * view.scale} width={LIMIT * 2 * view.scale}
      height={LIMIT * 2 * view.scale} fill="url(#editor-grid)" stroke="#8de8ff66" />
  </>
}
