import { useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import { districtMap } from '../../galaxy/wangting/map'
import { EDITOR_FOV, Y_EDIT, type Tool } from './constants'
import { bounds, type Point } from './geometry'

export type View = { x: number; z: number; scale: number; zoom: number; flat: boolean }
export type CameraActions = {
  reset: () => void
  focus: (points: Point[]) => void
  locateCell: (regionId: string, index: number, section: boolean) => void
  zoom: (factor: number) => void
}
type Props = {
  actions: RefObject<CameraActions | null>
  tool: Tool
  overview: Point[]
  area?: Point[]
  inspect: boolean
  onView: (view: View) => void
}

const span = 2 * Math.tan(MathUtils.degToRad(EDITOR_FOV / 2))
const min = .65
const max = 110

function fit(points: Point[], width: number, height: number, tilt: boolean, dock = false) {
  const box = bounds(points.length ? points : [[-7, -5], [7, 5]])
  const inset = dock ? Math.min(64, height * .2) : 0
  const distance = Math.max((box.height + (tilt ? .9 : 0)) * height / (height - inset), box.width * height / width, .8)
  const target = new Vector3(box.x, tilt ? 0 : Y_EDIT, box.z + distance * inset * .6 / height)
  const offset = new Vector3(0, 1, tilt ? .88 : .000001).normalize()
  const position = target.clone().addScaledVector(offset, Math.min(max, distance / span * (tilt ? 1.36 : 1.22)))
  return { target, position }
}

type Pose = ReturnType<typeof fit>

export default function EditorCamera({ actions, tool, overview, area, inspect, onView }: Props) {
  const orbit = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { width, height } = useThree(s => s.size)
  const motion = useRef<{ from: Pose; to: Pose; elapsed: number } | null>(null)
  const initial = useRef(true)
  const last = useRef<View | null>(null)
  const home = useMemo(() => fit(overview, width, height, false), [overview, width, height])
  const base = home.position.distanceTo(home.target)
  const previous = useRef({ width, height, base })

  useLayoutEffect(() => {
    const controls = orbit.current
    if (!controls) return
    const { target, object } = controls
    function go(to: Pose) {
      if (initial.current || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        motion.current = null
        target.copy(to.target)
        object.position.copy(to.position)
        controls?.update()
      } else {
        const from = { target: target.clone(), position: object.position.clone() }
        motion.current = { from, to, elapsed: 0 }
      }
    }
    const reset = () => go(fit(inspect ? area ?? [] : overview, width, height, inspect))
    const focus = (points: Point[]) => go(fit(points, width, height, inspect, !inspect))
    const locateCell = (id: string, index: number, section: boolean) => {
      if (!area || !inspect) return
      try {
        const cell = districtMap(id, area, section).cells[index]
        if (cell) focus([[cell.point.x, cell.point.z]])
      } catch {
        // 未闭合的星区可能暂时无法生成空间块。
        reset()
      }
    }
    const zoom = (factor: number) => {
      const next = motion.current?.to ?? { target, position: object.position }
      const offset = next.position.clone().sub(next.target)
      offset.setLength(MathUtils.clamp(offset.length() / factor, min, max))
      go({ target: next.target.clone(), position: offset.add(next.target) })
    }
    actions.current = { reset, focus, zoom, locateCell }
    return () => { actions.current = null }
  }, [actions, overview, area, inspect, width, height])

  // 窗口或侧栏改变宽度时保留观察中心和相对缩放，不随每次改点重新取景。
  useLayoutEffect(() => {
    const prev = previous.current
    previous.current = { width, height, base }
    if ((prev.width !== width || prev.height !== height) && prev.base !== base) {
      actions.current?.zoom(prev.base / base)
    }
  }, [actions, width, height, base])

  useLayoutEffect(() => {
    if (area?.length) actions.current?.focus(area)
    else actions.current?.reset()
    initial.current = false
  }, [actions, area, inspect, tool])

  useFrame((_, dt) => {
    const controls = orbit.current
    if (!controls) return
    const { object, target } = controls
    const move = motion.current
    if (move) {
      move.elapsed += Math.min(dt, .06)
      const t = MathUtils.smoothstep(move.elapsed, 0, .36)
      target.lerpVectors(move.from.target, move.to.target, t)
      object.position.lerpVectors(move.from.position, move.to.position, t)
      controls.update()
      if (t === 1) motion.current = null
    } else if (!inspect && (Math.abs(target.y - Y_EDIT) > .0001 || object.position.y - target.y < controls.getDistance() * .999999)) {
      // 从斜视切回绘制的过渡可能被平移或滚轮打断，始终先校正到编辑平面。
      const distance = controls.getDistance()
      target.y = Y_EDIT
      object.position.copy(target).add(new Vector3(0, distance, distance * .000001))
      controls.update()
    }
    // 俯视编辑时，相机正对 XZ 平面，手柄大小固定为屏幕像素。
    const distance = controls.getDistance()
    const flat = !inspect && object.position.y - target.y > distance * .999999
    const scale = height / (distance * span)
    const x = width / 2 - target.x * scale, z = height / 2 - target.z * scale
    const prev = last.current
    const zoom = Math.round(base / distance * 100)
    if (prev && prev.x === x && prev.z === z && prev.scale === scale && prev.flat === flat && prev.zoom === zoom) return
    last.current = { x, z, scale, zoom, flat }
    onView(last.current)
  })

  return <OrbitControls ref={orbit} enableRotate={inspect} zoomToCursor={!inspect} screenSpacePanning={inspect}
    onStart={() => { motion.current = null }}
    mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 0 }}
    enableDamping={false} minDistance={min} maxDistance={max} zoomSpeed={1.2} panSpeed={1} />
}
