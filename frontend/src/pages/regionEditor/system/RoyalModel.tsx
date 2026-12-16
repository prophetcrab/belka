import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { AdditiveBlending, Group, InstancedMesh, Mesh } from 'three'
import { royalModels } from '../../../assets/urls'
import { fortressRadius, fortressSites, orbitParts, ringLayout, royalRadii, type OrbitPart } from '../../../data/royalModels'
import type { City } from '../../../types/map'
import { haloTex32Bright } from '../../../galaxy/utils'
import { bodyVertex } from './bodyShaders'

type Props = { kind: keyof typeof royalModels; cities?: City[]; playing: boolean; solo: boolean; part?: OrbitPart }

function CityLabels({ cities }: { cities: City[] }) {
  // 只用低面数球体做标签遮挡，避免逐帧拾取街区的所有建筑。
  const surface = useRef<Mesh>(null!)
  return <>
    <mesh ref={surface} visible={false}><sphereGeometry args={[1, 24, 16]} /></mesh>
    {fortressSites.map((site, i) => cities[i]?.name &&
      <Html key={i} position={site} center occlude={[surface]} zIndexRange={[3, 1]} style={{ pointerEvents: 'none' }}>
        <span className="sys-city-label">{cities[i].name}<small>{cities[i].population}</small></span>
      </Html>)}
  </>
}

export default function RoyalModel({ kind, cities, playing, solo, part }: Props) {
  const { scene } = useGLTF(royalModels[kind])
  const orbit = kind === 'orbit'
  const fortress = kind === 'fortress'
  const spin = useRef<Group>(null)
  const heartOnly = part === orbitParts[2]
  const frame = heartOnly ? .72 : part === orbitParts[0] ? ringLayout.inner + .18 : ringLayout.edge
  const heartY = heartOnly ? 0 : ringLayout.heartY
  const model = useMemo(() => {
    const root = scene.clone(true)
    root.traverse(node => {
      if (node.userData.detail) node.visible = solo
      // 主星用连续球面拾取，跳过逐栋建筑的射线检测。
      if (!orbit && node instanceof InstancedMesh) node.raycast = () => {}
    })
    const [inner, outer, heart] = orbitParts.map(name => root.getObjectByName(name))
    return { root, inner, outer, heart }
  }, [scene, orbit, solo])

  useLayoutEffect(() => {
    for (const item of [model.inner, model.outer, model.heart]) {
      if (item) item.visible = !part || item.name === part
    }
    if (model.heart) model.heart.position.y = heartY
  }, [model, part, heartY])

  // 几何与材质由 GLTF 缓存共享，每份克隆只释放自己的实例缓冲。
  useEffect(() => () => model.root.traverse(node => {
    if (node instanceof InstancedMesh) node.dispose()
  }), [model])

  useFrame((_, delta) => {
    if (!playing) return
    const dt = Math.min(delta, .06)
    if (!orbit) spin.current?.rotateY(dt * (fortress ? .038 : .056))
    model.inner?.rotateY(dt * .074)
    model.outer?.rotateY(dt * -.032)
    if (model.heart && model.inner) model.heart.rotation.y = Math.sin(model.inner.rotation.y * 3) * .22
  })

  // 文件共用千公里单位，归一到布局分配的外缘半径。
  const scale = orbit ? ringLayout.edge / frame / royalRadii.orbit : 1 / (fortress ? fortressRadius : royalRadii.city)
  return <group rotation={orbit ? [0, 0, 0] : [.1, 0, -.13]} scale={fortress ? .94 : 1}>
    <group ref={spin}>
      <primitive object={model.root} scale={scale} dispose={null} />
      {fortress && cities && <CityLabels cities={cities} />}
    </group>
    {orbit && (!part || heartOnly) && <sprite position={[0, heartY / frame, .12 / frame]} scale={.84 / frame} raycast={() => {}}>
      <spriteMaterial map={haloTex32Bright()} color="#45e7ff" transparent opacity={.45}
        blending={AdditiveBlending} depthWrite={false} />
    </sprite>}
    {!orbit && <mesh raycast={() => {}}>
      <sphereGeometry args={[fortress ? 1.012 : .967, 96, 64]} />
      <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending} vertexShader={bodyVertex}
        fragmentShader={`varying vec3 vNormal; varying vec3 vEye;
          void main() {
            float rim = 1. - max(0., dot(normalize(vNormal), normalize(vEye)));
            gl_FragColor = vec4(.25,.67,1.,pow(rim,3.) * .84);
          }`} />
    </mesh>}
  </group>
}
