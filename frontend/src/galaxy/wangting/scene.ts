import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { randomStream } from '../starField.ts'
import type { District } from './partition.ts'
import { buildDistrictGeometry } from './geometry.ts'

function stars(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const rand = randomStream(230)
  canvas.width = innerWidth
  canvas.height = innerHeight
  for (let i = 0; i < canvas.width * canvas.height / 620; i++) {
    const x = rand() * canvas.width, y = rand() * canvas.height
    const brightness = rand() ** 5
    ctx.fillStyle = 'rgba(186,218,255,' + (0.13 + brightness * 0.58) + ')'
    ctx.beginPath()
    ctx.arc(x, y, 0.28 + 0.7 * brightness, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function createScene(outline: number[][], minY: number, onPick: (i: number) => void) {
  const canvas = document.querySelector<HTMLCanvasElement>('#map')!
  const marker = document.querySelector<HTMLElement>('#marker')!
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.55
  controls.maxZoom = 9
  const body = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.62, metalness: 0.16, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }))
  const edges = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.78, depthWrite: false,
  }))
  const hidden = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({
    color: '#ffc466', transparent: true, opacity: 0.8, depthFunc: T.GreaterDepth, depthWrite: false,
  }))
  hidden.frustumCulled = false
  hidden.renderOrder = 2
  const key = new T.DirectionalLight(0xdfffff, 2.3)
  key.position.set(-2, 4, 2)
  const rim = new T.DirectionalLight(0x9dccff, 2)
  rim.position.set(1, 1, -3)
  const fill = new T.DirectionalLight(0xb7dcff, 2.65)
  fill.position.set(1.5, -3, -1)
  scene.add(body, edges, hidden, key, rim, fill, new T.HemisphereLight(0xbcdfff, 0x6481bb, 1.13))

  const base = outline.map(([x, z]) => new T.Vector3(x, minY - 0.08, z))
  const footprint = new T.LineLoop(new T.BufferGeometry().setFromPoints(base),
    new T.LineBasicMaterial({ color: 0x65e2ff, transparent: true, opacity: 0.52 }))
  const center = new T.Box3().setFromPoints(base).getCenter(new T.Vector3()).setY(0)
  const grid = new T.GridHelper(6, 24, 0x75bde8, 0x75bde8)
  grid.material.transparent = true
  grid.material.opacity = 0.082
  grid.position.copy(center).setY(base[0].y - 0.002)
  scene.add(footprint, grid)
  let ids: number[] = [], focus = new T.Box3(), isolated = false
  function draw() {
    grid.visible = footprint.visible = !isolated && camera.position.y > 0
    renderer.render(scene, camera)
    marker.hidden = isolated || focus.isEmpty()
    if (marker.hidden) return
    const p = focus.getCenter(new T.Vector3()).project(camera)
    const x = (p.x + 1) * innerWidth / 2, y = (1 - p.y) * innerHeight / 2
    marker.style.left = x + 'px'
    marker.style.top = y + 'px'
    marker.hidden = x < 0 || x + marker.offsetWidth + 32 > innerWidth || y < 64 || y > innerHeight - 100
  }
  function frame() {
    const span = isolated ? focus.getSize(new T.Vector3()).length() : 5.64
    const width = span * Math.max(1.09, innerWidth / innerHeight / (isolated ? 0.64 : 1.52))
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = width * innerHeight / innerWidth * 0.44
    camera.bottom = -width * innerHeight / innerWidth * 0.56
    camera.updateProjectionMatrix()
  }
  function view(mode: string) {
    const direction = mode === 'top' ? [0, 1, 0.0001] : mode === 'side' ? [0, 0, 1] : [0.33, 0.65, 1]
    camera.zoom = 1
    controls.target.copy(isolated ? focus.getCenter(new T.Vector3()) : center)
    camera.position.fromArray(direction).multiplyScalar(8).add(controls.target)
    frame()
    controls.update()
    draw()
  }
  function resize() {
    stars(document.querySelector<HTMLCanvasElement>('#sky')!)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(innerWidth, innerHeight)
    frame()
    draw()
  }
  controls.addEventListener('change', draw)
  controls.addEventListener('start', () => document.querySelectorAll('nav button').forEach(b => b.removeAttribute('aria-pressed')))
  window.addEventListener('resize', resize)
  resize()
  view('orbit')

  const down = new T.Vector2()
  canvas.addEventListener('pointerdown', e => down.set(e.clientX, e.clientY))
  canvas.addEventListener('click', e => {
    if (isolated || down.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 4) return
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(e.clientX * 2 / innerWidth - 1, 1 - e.clientY * 2 / innerHeight), camera)
    const hit = ray.intersectObject(body)[0]
    if (hit?.faceIndex != null) onPick(ids[hit.faceIndex])
  })
  return {
    view,
    update(cells: District[], name: string, active: number, single: boolean, ceiling: number, gap: number) {
      const result = buildDistrictGeometry(cells, active, single, ceiling, gap)
      body.geometry.dispose()
      edges.geometry.dispose()
      hidden.geometry.dispose()
      hidden.geometry = new T.BufferGeometry()
      hidden.geometry.setAttribute('position', new T.Float32BufferAttribute(result.outline, 3))
      body.geometry = result.mesh
      edges.geometry = result.wire
      ids = result.ids
      marker.textContent = name
      focus = result.focus
      if (isolated !== single || single) {
        isolated = single
        const offset = camera.position.clone().sub(controls.target)
        controls.target.copy(single ? focus.getCenter(new T.Vector3()) : center)
        camera.position.copy(controls.target).add(offset)
        camera.zoom = 1
        frame()
        controls.update()
      }
      draw()
      return !focus.isEmpty()
    },
  }
}
