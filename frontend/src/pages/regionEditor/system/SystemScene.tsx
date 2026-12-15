import { useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Billboard, Html, OrbitControls, Stars } from '@react-three/drei'
import { AdditiveBlending, Color, DoubleSide, Group, PerspectiveCamera, Vector3 } from 'three'
import StationModel from './StationModel'
import BeltModel from './BeltModel'
import { haloTex32Bright } from '../../../galaxy/utils'
import { bodyFragment, bodyVertex, ringFragment, ringVertex } from './bodyShaders'
import { minRadiusPx, planetStyle, systemPositions, type Body, type SelectBody, type System } from './layout'

type Props = {
  system: System
  selected?: Body
  select: SelectBody
  labels: boolean
  solo: boolean
  playing: boolean
  reset: number
}

function BodyModel({ body, playing, solo }: { body: Body; playing: boolean; solo: boolean }) {
  const star = body.kind === 'star'
  const blackHole = star && body.type === 'BH'
  const neutron = star && body.type === 'NS'
  const globe = useRef<Group>(null)
  const halo = useMemo(() => haloTex32Bright(), [])
  const type = star ? blackHole ? 13 : neutron ? 12 : body.type === 'WD' ? 11 : 10
    : (planetStyle[body.type] ?? planetStyle.岩石).material
  const uniforms = useMemo(() => ({
    uType: { value: type },
    uHot: { value: blackHole },
    uSeed: { value: (body.index + 1) * 2.31 + (body.parent ?? 0) * .42 },
    uTime: { value: 0 },
    uTint: { value: new Color(body.tint) },
    uLight: { value: new Vector3(-.83, .48, .72) },
  }), [type, blackHole, body.index, body.parent, body.tint])

  useFrame((_, delta) => {
    const item = globe.current
    if (!item) return
    if (!star && !solo) {
      item.getWorldPosition(uniforms.uLight.value).negate().normalize()
      uniforms.uLight.value.y += .18
    }
    if (!playing) return
    const dt = Math.min(delta, .06)
    item.rotation.y += dt * (star ? .05 : .13)
    uniforms.uTime.value += dt
  })

  return <group rotation={[.08, 0, blackHole ? -.35 : .26]}>
    <group ref={globe} rotation={[0, -.28, 0]}>
      <mesh>
        <sphereGeometry args={[1, solo ? 96 : 56, solo ? 64 : 40]} />
        <shaderMaterial uniforms={uniforms} vertexShader={bodyVertex} fragmentShader={bodyFragment} />
      </mesh>
    </group>
    {star && <sprite scale={blackHole ? 5.5 : 7} raycast={() => {}}>
      <spriteMaterial map={halo} color={blackHole ? '#ff7c33' : body.tint} depthWrite={false}
        blending={AdditiveBlending} transparent opacity={blackHole ? .32 : .72} />
    </sprite>}
    {(blackHole || body.type === '气态') && <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[blackHole ? 1.01 : 1.12, blackHole ? 2.62 : 1.86, 128]} />
      <shaderMaterial uniforms={uniforms} vertexShader={ringVertex} fragmentShader={ringFragment}
        side={DoubleSide} transparent depthWrite={false} />
    </mesh>}
    {blackHole && <mesh>
      <sphereGeometry args={[1.009, 96, 56]} />
      <shaderMaterial vertexShader={bodyVertex} transparent depthWrite={false} blending={AdditiveBlending}
        fragmentShader={`varying vec3 vNormal; varying vec3 vEye;
          void main() {
            float edge = 1. - max(0., dot(normalize(vNormal), normalize(vEye)));
            gl_FragColor = vec4(1.,.74,.48,pow(edge,5.));
          }`} />
    </mesh>}
    {neutron && [-1, 1].map(side => <group key={side} rotation={[0, 0, side > 0 ? 0 : Math.PI]}>
      <mesh position={[0, 1.85, 0]}>
        <coneGeometry args={[.16, 2.6, 32]} />
        <meshBasicMaterial color="#96ddff" blending={AdditiveBlending} transparent opacity={.62} depthWrite={false} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[.58, .57 * side, 0]}>
        <torusGeometry args={[1.07, .012, 6, 80]} />
        <meshBasicMaterial color="#75e2ff" transparent opacity={.45} />
      </mesh>
    </group>)}
  </group>
}

function Camera({ extent, solo }: { extent: number; solo: boolean }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size } = useThree()
  const fit = useRef(0)
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || !controls.current) return
    const aspect = size.width / size.height
    const distance = extent / Math.sin(camera.fov * Math.PI / 360) * Math.max(1, 1 / aspect)
    // 调直径、带宽或展开画布时只补偿取景范围，保留手动旋转、缩放和平移。
    if (fit.current > 0) {
      const ratio = distance / fit.current
      camera.position.multiplyScalar(ratio)
      controls.current.target.multiplyScalar(ratio)
    } else {
      camera.position.set(.08, solo ? .38 : .94, 1).normalize().multiplyScalar(distance * 1.08)
      controls.current.target.set(0, 0, 0)
    }
    fit.current = distance
    controls.current.update()
  }, [camera, extent, size.width, size.height, solo])
  return <OrbitControls ref={controls} enablePan={!solo} enableDamping dampingFactor={.12}
    minDistance={solo ? extent * .8 : .15} maxDistance={extent * 14} />
}

function modelExtent(body: Body) {
  if (body.belt) return body.radius + .6
  if (body.type === 'NS') return body.radius * 3.4
  if (body.type === 'BH') return body.radius * 2.9
  if (body.type === '气态') return body.radius * 2.1
  return body.radius * (body.structure ? 1.24 : 1.48)
}

function Orrery({ system, selected, select, labels, solo, playing, reset }: Props) {
  const clock = useRef(0)
  const groups = useRef(new Map<string, Group>())
  const rings = useRef(new Map<string, Group>())
  const bodies = solo && selected ? [selected] : system.bodies
  const extent = solo && selected ? modelExtent(selected) : system.extent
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
      const pixels = minRadiusPx[body.kind]
      group.scale.setScalar(Math.max(body.radius, pixels * depth / focal))
      if (body.parent !== undefined) {
        const center = positions.get('p' + body.parent)!
        rings.current.get(body.id)?.position.set(center.x, 0, center.z)
      }
    }
  }, -2)

  return <>
    <Camera key={reset + (solo ? selected?.id ?? 'solo' : 'all')} extent={extent} solo={solo} />
    <Stars radius={100} depth={120} count={3800} factor={2.6} saturation={.35} fade speed={0} />
    <hemisphereLight intensity={1.45} color="#edf6ff" groundColor="#9488ac" />
    <directionalLight position={[4, 6, 3]} intensity={3.2} color="#fff1d6" />
    <directionalLight position={[-3, 1, -4]} intensity={2.3} color="#86bcff" />
    {bodies.map(body => body.belt && <BeltModel key={body.id} body={body} active={body.id === selected?.id}
      solo={solo} labels={labels} select={select} playing={playing} />)}
    {!solo && bodies.map(body => !body.belt && body.kind !== 'star' && <group key={body.id}
      ref={node => { if (node) rings.current.set(body.id, node); else rings.current.delete(body.id) }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[body.orbit - extent * .0018, body.orbit + extent * .0018, 192]} />
        <meshBasicMaterial color={selected?.id === body.id ? '#8eefff' : '#8ebde2'} side={DoubleSide}
          transparent depthWrite={false} opacity={selected?.id === body.id ? .7 : .26} />
      </mesh>
    </group>)}
    {bodies.map(body => !body.belt && <group key={body.id + String(solo)} scale={body.radius}
      ref={node => { if (node) groups.current.set(body.id, node); else groups.current.delete(body.id) }}
      onClick={event => {
        event.stopPropagation()
        if (event.delta < 4) select(body)
      }}>
      {body.structure
        ? <StationModel kind={body.structure} playing={playing} solo={solo} />
        : <BodyModel body={body} playing={playing} solo={solo} />}
      {!solo && labels && (body.kind !== 'moon' || selected?.id === body.id) &&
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
