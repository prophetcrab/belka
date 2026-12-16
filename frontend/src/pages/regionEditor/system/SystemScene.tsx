import { useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Billboard, Html, OrbitControls, Stars } from '@react-three/drei'
import { DoubleSide, Group, PerspectiveCamera } from 'three'
import CelestialModel from './CelestialModel'
import BeltModel from './BeltModel'
import { ROYAL_ORBIT, ROYAL_WORLD, FORTRESS_WORLD } from '../../../data/worldOptions'
import { orbitParts, type OrbitPart } from '../../../data/royalModels'
import { minPixels, systemPositions, type Body, type RoyalPair, type SelectBody, type System } from './layout'

type Props = {
  system: System
  selected?: Body
  select: SelectBody
  labels: boolean
  cityLabels: boolean
  solo: boolean
  pair?: RoyalPair
  part?: OrbitPart
  trueScale: boolean
  playing: boolean
  reset: number
}

function Camera({ extent, solo, rings }: { extent: number; solo: boolean; rings: boolean }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size } = useThree()
  const fit = useRef(0)
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || !controls.current) return
    const aspect = size.width / size.height
    const distance = extent / Math.sin(camera.fov * Math.PI / 360) * Math.max(rings ? .92 : 1, 1 / aspect)
    // 调直径、带宽或展开画布时只补偿取景范围，保留手动旋转、缩放和平移。
    if (fit.current > 0) {
      const ratio = distance / fit.current
      camera.position.multiplyScalar(ratio)
      controls.current.target.multiplyScalar(ratio)
    } else {
      camera.position.set(.08, rings ? .51 : solo ? .38 : .94, 1).normalize().multiplyScalar(distance * 1.08)
      controls.current.target.set(0, 0, 0)
    }
    fit.current = distance
    controls.current.update()
  }, [camera, extent, size.width, size.height, solo, rings])
  return <OrbitControls ref={controls} enablePan={!solo} enableDamping dampingFactor={.12}
    minDistance={solo ? extent * .8 : .15} maxDistance={extent * 14} />
}

function modelExtent(body: Body) {
  if (body.belt) return body.radius + .6
  if (body.type === ROYAL_ORBIT) return body.radius
  if (body.type === ROYAL_WORLD || body.type === FORTRESS_WORLD) return body.radius * 1.08
  if (body.type === 'NS') return body.radius * 3.4
  if (body.type === 'BH') return body.radius * 2.9
  if (body.type === '气态') return body.radius * 2.1
  return body.radius * (body.structure ? 1.24 : 1.48)
}

function Orrery({ system, selected, select, labels, cityLabels, solo, pair, part, trueScale, playing, reset }: Props) {
  const clock = useRef(0)
  const groups = useRef(new Map<string, Group>())
  const rings = useRef(new Map<string, Group>())
  const bodies = pair ?? (solo && selected ? [selected] : system.bodies)
  const focus = pair?.[1] ?? selected
  const extent = solo && focus ? modelExtent(focus) : system.extent
  const actualRadius = trueScale && pair && pair[1].sizeRatio ? pair[1].radius / pair[1].sizeRatio : undefined
  const positions = useMemo(() => systemPositions(system, 0), [system])

  useLayoutEffect(() => {
    systemPositions(system, clock.current, positions)
  }, [system, positions])

  useFrame(({ camera, size }, dt) => {
    if (solo) return
    if (playing) {
      clock.current += Math.min(dt, .06)
      systemPositions(system, clock.current, positions)
    }
    const focal = size.height * camera.projectionMatrix.elements[5] * .5
    for (const body of bodies) {
      const group = groups.current.get(body.id)
      if (body.belt || !group) continue
      const pos = positions.get(body.id)!
      group.position.set(pos.x, 0, pos.z)
      // 在相机空间设置像素下限，缩远时也能直接选中小天体。
      const m = camera.matrixWorldInverse.elements
      const depth = -(m[2] * pos.x + m[10] * pos.z + m[14])
      const pixels = minPixels(body)
      group.scale.setScalar(Math.max(body.radius, pixels * depth / focal))
      if (body.parent !== undefined) {
        const center = positions.get('p' + body.parent)!
        rings.current.get(body.id)?.position.set(center.x, 0, center.z)
      }
    }
  }, -2)

  return <>
    <Camera key={reset + (solo ? 'solo' + focus?.id : system.bodies[0]?.id ?? 'all') + (part ?? '')} extent={extent} solo={solo}
      rings={solo && focus?.type === ROYAL_ORBIT && part !== orbitParts[2]} />
    <Stars radius={100} depth={120} count={3800} factor={2.6} saturation={.35} fade speed={0} />
    <hemisphereLight intensity={1.45} color="#edf6ff" groundColor="#9488ac" />
    <directionalLight position={[4, 6, 3]} intensity={3.2} color="#fff1d6" />
    <directionalLight position={[-3, 1, -4]} intensity={2.3} color="#86bcff" />
    {bodies.map(body => body.belt && <BeltModel key={body.id} body={body} active={body.id === selected?.id}
      solo={solo} labels={labels} select={select} playing={playing} />)}
    {!solo && bodies.map(body => !body.belt && body.kind !== 'star' && body.orbit > 0 && <group key={body.id}
      ref={node => { if (node) rings.current.set(body.id, node); else rings.current.delete(body.id) }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[body.orbit - extent * .0018, body.orbit + extent * .0018, 192]} />
        <meshBasicMaterial color={selected?.id === body.id ? '#8eefff' : '#8ebde2'} side={DoubleSide}
          transparent depthWrite={false} opacity={selected?.id === body.id ? .7 : .26} />
      </mesh>
    </group>)}
    {bodies.map(body => !body.belt && <group key={body.id + String(solo)}
      scale={body === pair?.[0] ? actualRadius ?? body.radius : body.radius}
      ref={node => { if (node) groups.current.set(body.id, node); else groups.current.delete(body.id) }}
      onClick={event => {
        event.stopPropagation()
        if (event.delta < 4) select(body)
      }}>
      <CelestialModel body={body} playing={playing} solo={solo} cityLabels={cityLabels} part={part} />
      {!solo && labels && (body.kind !== 'moon' || selected?.id === body.id ||
        body.showName && system.bodies[0]?.kind === 'planet') &&
        !(selected?.type === ROYAL_ORBIT && body.kind === 'planet' && body.index === selected.parent) &&
        <Billboard>
          <Html center position={[0, 1.15, 0]} zIndexRange={[3, 1]} style={{ pointerEvents: 'none' }}>
            <span className="sys-label" data-active={selected?.id === body.id}>{body.name}</span>
          </Html>
        </Billboard>}
    </group>)}
  </>
}

export default function SystemScene(props: Props) {
  return <Canvas className="sys-scene" dpr={[1, 1.5]} gl={{ antialias: true }}
    camera={{ fov: 40, near: .005, far: 3000 }} aria-label="3D 星系预览">
    <Orrery {...props} />
  </Canvas>
}
