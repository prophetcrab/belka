import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { useFrame, type RootState } from '@react-three/fiber'
import { Pass } from 'postprocessing'
import * as THREE from 'three'
import { glassVertex, glassFragment } from './glassShader'

/** 借用色调映射之后、SMAA 之前的画面。只传纹理引用，不复制像素或交换缓冲。 */
class GalaxyImage extends Pass {
  readonly image = new THREE.Uniform<THREE.Texture | null>(null)

  constructor() {
    super('GalaxyImage')
    this.needsSwap = false
  }

  render(_renderer: THREE.WebGLRenderer, input: THREE.WebGLRenderTarget | null) {
    this.image.value = input?.texture ?? null
  }
}

const RAD = Math.PI / 180
const MARGIN = 24 // 给轮廓外的柔光留出空间

export type GlassAnchors = {
  sidebar: RefObject<HTMLDivElement | null>
  detail: RefObject<HTMLDivElement | null> | null
}

function makePanel(source: GalaxyImage, detail: boolean) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 3000)
  const mount = new THREE.Group()
  scene.add(mount)

  const geometry = new THREE.PlaneGeometry(1, 1)
  const screen = new THREE.Vector2()
  const core = new THREE.Vector3()
  const pointer = new THREE.Vector2()
  let anchor: HTMLElement | null = null
  let viewportWidth = 0
  let viewportHeight = 0
  function sheet(front: boolean) {
    const halfSize = new THREE.Vector2()
    const material = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      defines: front ? { FRONT: 1 } : {},
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      uniforms: {
        galaxy: source.image,
        transmission: { value: detail ? .48 : 1 },
        screenSize: { value: screen },
        halfSize: { value: halfSize },
        pointer: { value: pointer },
        core: { value: core },
        radius: { value: 0 },
        thickness: { value: front ? 7 : 4 },
      },
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = front ? 2 : 1
    mount.add(mesh)
    return {
      material,
      resize(width: number, height: number, radius: number, z: number) {
        mesh.position.z = z
        mesh.scale.set(width + 2 * MARGIN, height + 2 * MARGIN, 1)
        halfSize.set(width / 2, height / 2)
        material.uniforms.radius.value = radius
      },
    }
  }

  const base = sheet(false)
  const face = sheet(true)
  let compact = false
  let dirty = true
  // 详情内切换档案时，面板尺寸会改变，但视口和挂载节点不变。
  let resized = false
  const observer = new ResizeObserver(() => { resized = true })

  function layout(el: HTMLElement, width: number, height: number) {
    if (anchor !== el) {
      observer.disconnect()
      observer.observe(el)
      anchor = el
    }
    resized = false
    viewportWidth = width
    viewportHeight = height
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    const gap = parseFloat(style.getPropertyValue('--inset'))
    const focal = parseFloat(style.perspective)
    const [ox, oy] = style.perspectiveOrigin.split(' ').map(parseFloat)
    compact = width <= 1000
    // 以 CSS 像素为世界单位，把相机光轴移到面板的 perspective-origin。
    camera.position.z = focal
    camera.far = focal * 2
    camera.fov = 2 * Math.atan(height / (2 * focal)) / RAD
    camera.setViewOffset(width, height, width / 2 - rect.left - ox, height / 2 - rect.top - oy, width, height)
    mount.position.set(rect.width / 2 - ox, oy - rect.height / 2, 0)

    // 两块板在同一局部坐标系内。限制深度，确保近侧板的投影落在基座内。
    const depth = Math.min(9, gap * .65, focal * gap / (2 * Math.max(rect.height, rect.width)))
    const radius = gap + (compact ? 12 : 16)
    base.resize(rect.width, rect.height, radius, -depth)
    face.resize(rect.width - 2 * gap, rect.height - 2 * gap, radius - gap, 0)
    dirty = true
  }

  function update(el: HTMLElement, target: THREE.Vector2, delta: number) {
    if (!dirty && pointer.equals(target)) return
    pointer.lerp(target, 1 - Math.exp(-12 * delta))
    if (pointer.distanceToSquared(target) < .00001) pointer.copy(target)
    // 详情版面较宽，减小偏转，保证近端的关闭按钮始终留在视口内。
    const x = detail ? (compact ? 0 : 1 - pointer.y * .55) : (compact ? 2 : 4) - pointer.y * 1.6
    const y = detail ? (compact ? 0 : -7 + pointer.x * .85) : (compact ? 8 : 17) + pointer.x * 2
    mount.rotation.set(-x * RAD, y * RAD, 0, 'YXZ')
    el.style.setProperty('--tilt', `rotateY(${y}deg) rotateX(${x}deg)`)
    dirty = false
  }

  function draw(el: HTMLElement | null, state: RootState, target: THREE.Vector2, delta: number) {
    if (!el || el.inert) {
      if (anchor) observer.disconnect()
      anchor = null
      return
    }
    const { gl, camera: galaxyCamera, size: { width, height } } = state
    if (resized || anchor !== el || width !== viewportWidth || height !== viewportHeight) layout(el, width, height)
    update(el, target, delta)
    gl.getDrawingBufferSize(screen)
    core.set(0, 0, 0).project(galaxyCamera)
    gl.render(scene, camera)
    if (!el.hasAttribute('data-rendered')) el.setAttribute('data-rendered', '')
  }

  function dispose() {
    observer.disconnect()
    anchor?.removeAttribute('data-rendered')
    anchor?.style.removeProperty('--tilt')
    anchor = null
    base.material.dispose()
    face.material.dispose()
    geometry.dispose()
  }
  return { draw, dispose }
}

export default function GlassPanels({ sidebar, detail }: GlassAnchors) {
  const panels = useMemo(() => {
    const source = new GalaxyImage()
    return {
      source,
      target: new THREE.Vector2(),
      sidebar: makePanel(source, false),
      detail: makePanel(source, true),
    }
  }, [])

  useLayoutEffect(() => {
    const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    const reset = () => panels.target.set(0, 0)
    function move(e: PointerEvent) {
      if (e.pointerType === 'mouse' && !e.buttons && motion.matches) {
        panels.target.set(2 * e.clientX / window.innerWidth - 1, 2 * e.clientY / window.innerHeight - 1)
      }
    }
    window.addEventListener('pointermove', move)
    motion.addEventListener('change', reset)
    return () => {
      window.removeEventListener('pointermove', move)
      motion.removeEventListener('change', reset)
      panels.sidebar.dispose()
      panels.detail.dispose()
      panels.source.image.value = null
    }
  }, [panels])

  // 两个面板共用一帧银河。窄屏打开详情时只绘制详情的两层玻璃。
  useFrame((state, delta) => {
    const { gl, size } = state
    if (!panels.source.image.value) return
    const clear = gl.autoClear
    gl.autoClear = false
    try {
      const menu = size.width <= 1000 && detail ? null : sidebar.current
      panels.sidebar.draw(menu, state, panels.target, delta)
      panels.detail.draw(detail?.current ?? null, state, panels.target, delta)
    } finally {
      gl.autoClear = clear
    }
  }, 2)

  return <primitive object={panels.source} dispose={null} />
}
