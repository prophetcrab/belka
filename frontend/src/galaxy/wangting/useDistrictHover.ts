import { useEffect, useMemo } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Matrix4, type BufferGeometry } from 'three'
import type { ReadoutRef } from './DistrictReadout'
import { DistrictHover } from './hover'
import { districtRaycast } from './picking'

export function useDistrictHover(geometry: BufferGeometry | undefined, enabled: boolean,
  readout: ReadoutRef, region: string, rotating = false) {
  const state = useMemo(() => ({
    hover: new DistrictHover(), x: 0, y: 0, idle: 0, camera: new Matrix4(),
    motion: matchMedia('(prefers-reduced-motion: reduce)'),
  }), [geometry])
  const { hover } = state
  function clear() {
    hover.pointAt(-1)
    const el = readout.current
    if (el?.dataset.owner === region) el.removeAttribute('data-visible')
  }
  useEffect(() => clear, [state, enabled, readout, region])

  function move(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    if (!geometry || event.faceIndex == null || event.buttons || event.pointerType === 'touch') {
      clear()
      return
    }
    event.object.worldToLocal(hover.target.copy(event.point))
    hover.pointAt(geometry.attributes.aCell.getX(event.faceIndex * 3), event.faceIndex)
    state.x = event.clientX
    state.y = event.clientY
    state.idle = 0
  }

  useFrame(({ events, camera }, dt) => {
    if (!enabled || hover.index < 0) return
    const still = state.motion.matches
    // 星盘自转或滚轮缩放时，即使指针静止，下面的航区也会换。
    if ((state.idle += dt) > .085) {
      state.idle = 0
      if ((rotating && !still) || !camera.matrixWorld.equals(state.camera)) {
        state.camera.copy(camera.matrixWorld)
        events.update?.()
      }
    }
    const el = readout.current
    if (!el || hover.index < 0) return
    hover.dwell += Math.min(dt, .1)
    // 快速扫过不弹出标牌。已经停稳后随指针更新，不触发 React 重绘。
    if (hover.dwell < .16 && !el.hasAttribute('data-visible')) return
    const code = String(hover.index + 1).padStart(3, '0')
    if (el.dataset.owner !== region || el.dataset.code !== code) {
      el.dataset.owner = region
      el.dataset.code = code
      el.dataset.caption = region + '  ·  航区 ' + code
    }
    const position = 'translate3d(' + state.x + 'px, ' + state.y + 'px, 0px)'
    if (el.style.transform !== position) el.style.transform = position
    el.toggleAttribute('data-left', state.x > window.innerWidth - 212)
    el.toggleAttribute('data-below', state.y < 80)
    el.toggleAttribute('data-visible', true)
  })
  return {
    current: hover, uniforms: hover.uniforms, motion: state.motion,
    handlers: enabled ? {
      raycast: districtRaycast, onPointerMove: move, onPointerOut: clear, onPointerDown: clear,
    } : {},
  }
}
