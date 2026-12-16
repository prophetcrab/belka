import { useLayoutEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import type { OrbitView } from './districtCamera'
import type { SystemChart } from './systemChart'
import BeltModel from '../regionEditor/system/BeltModel'
import CelestialModel from '../regionEditor/system/CelestialModel'

// 平移正交镜头，保持恒星在模型原点，避免拖动星图时改变行星的向光面。
function CameraOffset({ x, y }: { x: number; y: number }) {
  const camera = useThree(state => state.camera)
  const invalidate = useThree(state => state.invalidate)
  useLayoutEffect(() => {
    camera.position.set(x, y, camera.position.z)
    invalidate()
  }, [camera, x, y, invalidate])
  return null
}

type Props = {
  frame: SystemChart
  view: OrbitView
  playing: boolean
  project: (delta: number) => SystemChart
}

function Orbits({ frame, view, playing, project }: Props) {
  const groups = useRef(new Map<string, Group>())
  // 同一帧先更新投影、拾取区域和模型位置，再由各模型更新光照与自转。
  useFrame((_, delta) => {
    const { entries } = project(playing ? Math.min(delta, .06) : 0)
    for (const { body, orbit, phase } of entries) {
      if (!body.belt) groups.current.get(body.id)?.position.set(orbit * Math.cos(phase), 0, orbit * Math.sin(phase))
    }
  }, -2)

  return <group rotation={[view.pitch, view.yaw, 0]}>
    {frame.entries.map(({ body, radius }) => body.belt
      ? <group key={body.id} scale={frame.scale}>
          <BeltModel body={body} playing={playing} labels={false} active={false} solo={false} select={() => {}} />
        </group>
      : <group key={body.id} scale={radius}
          ref={node => { if (node) groups.current.set(body.id, node); else groups.current.delete(body.id) }}>
          <CelestialModel body={body} playing={playing} solo={false} />
        </group>)}
  </group>
}

export default function SystemBodies(props: Props) {
  const { width, height, cx, cy } = props.frame
  return <div className="stellar-models" aria-hidden="true">
    <Canvas orthographic camera={{ position: [0, 0, 50000], near: 1, far: 100000 }}
      resize={{ offsetSize: true }} dpr={[1, 1.75]} frameloop={props.playing ? 'always' : 'demand'}
      gl={{ antialias: true, alpha: true }}>
      <hemisphereLight intensity={1.5} color="#deefff" groundColor="#9295b7" />
      <directionalLight position={[4, 6, 3]} intensity={3.4} color="#fff4d9" />
      <directionalLight position={[-3, 1, -4]} intensity={2.4} color="#86bcff" />
      <CameraOffset x={width / 2 - cx} y={cy - height / 2} />
      <Orbits {...props} />
    </Canvas>
  </div>
}
