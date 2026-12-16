import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Group, Vector3 } from 'three'
import { FORTRESS_WORLD, ROYAL_ORBIT, ROYAL_WORLD } from '../../../data/worldOptions'
import type { OrbitPart } from '../../../data/royalModels'
import { haloTex32Bright } from '../../../galaxy/utils'
import { bodyFragment, bodyVertex, ringFragment, ringVertex } from './bodyShaders'
import { planetStyle, type Body } from './layout'
import StationModel from './StationModel'
import RoyalModel from './RoyalModel'

type Props = { body: Body; playing: boolean; solo: boolean; cityLabels?: boolean; part?: OrbitPart }

export default function CelestialModel({ body, playing, solo, cityLabels, part }: Props) {
  if (body.type === ROYAL_WORLD || body.type === ROYAL_ORBIT || body.type === FORTRESS_WORLD) {
    const kind = body.type === ROYAL_ORBIT ? 'orbit' : body.type === FORTRESS_WORLD ? 'fortress' : 'planet'
    return <Suspense fallback={null}>
      <RoyalModel kind={kind} cities={solo && cityLabels ? body.cities : undefined} playing={playing} solo={solo} part={part} />
    </Suspense>
  }
  if (body.structure) return <StationModel kind={body.structure} playing={playing} solo={solo} />
  return <BodyModel body={body} playing={playing} solo={solo} />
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
  }), [type, blackHole, body.index, body.parent, body.tint, body.orbit === 0])

  useFrame((_, delta) => {
    const item = globe.current
    if (!item) return
    if (!star && !solo && body.orbit > 0) {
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
