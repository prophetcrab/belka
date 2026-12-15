import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Object3D } from 'three'
import { beltRocks } from './belts'
import type { BeltBody, SelectBody } from './layout'

type Props = { body: BeltBody; active: boolean; labels: boolean; select: SelectBody; playing: boolean; solo: boolean }

function RockGeometry() {
  const geo = useRef<IcosahedronGeometry>(null)
  useLayoutEffect(() => {
    const g = geo.current!
    const points = g.getAttribute('position')
    // 相同顶点使用相同的径向扰动，刻出不规则切面而不留下接缝。
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      const r = (.95 + .18 * Math.sin(x * 13 + y * 4) * Math.cos(z * 7 - x * 2)) / Math.hypot(x, y, z)
      points.setXYZ(i, x * r, y * r, z * r)
    }
    points.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }, [])
  return <icosahedronGeometry ref={geo} args={[1, 1]} />
}

export default function BeltModel({ body, active, labels, select, playing, solo }: Props) {
  const swarm = useRef<Group>(null)
  const mesh = useRef<InstancedMesh>(null)
  const { index, orbit, radius, type, belt } = body
  const crystal = type === '晶簇', metal = type === '金属', ice = type === '水冰'
  const rocks = useMemo(() => beltRocks(body), [index, orbit, radius, belt])
  const dust = useMemo(() => new Float32Array(rocks.flatMap(r => [r.x, r.y, r.z])), [rocks])
  useLayoutEffect(() => {
    const batch = mesh.current!
    const obj = new Object3D(), color = new Color()
    rocks.forEach(({ x, y, z, size, axis, color: tint }, i) => {
      obj.position.set(x, y, z)
      obj.rotation.set(axis * 4, axis, axis * 2)
      obj.scale.set(size * 1.12, size * (crystal ? 2.1 : .8), size * (.7 + .16 * axis))
      obj.updateMatrix()
      batch.setMatrixAt(i, obj.matrix)
      batch.setColorAt(i, color.set(tint))
    })
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    batch.computeBoundingSphere()
  }, [rocks, crystal])

  useFrame((_, dt) => {
    if (playing && swarm.current) swarm.current.rotation.y -= Math.min(dt, .06) * body.speed * (solo ? .32 : 1)
  })

  return <group position-z={solo ? -orbit : 0}>
    <group ref={swarm}>
      <instancedMesh ref={mesh} args={[undefined, undefined, rocks.length]} raycast={() => {}}>
        {crystal ? <octahedronGeometry /> : metal ? <dodecahedronGeometry /> : solo ? <RockGeometry /> : <icosahedronGeometry />}
        <meshStandardMaterial flatShading metalness={metal ? .55 : .09} roughness={ice || crystal ? .23 : metal ? .36 : .85}
          emissive={body.tint} emissiveIntensity={crystal ? .28 : .045} />
      </instancedMesh>
      {!solo && <points raycast={() => {}}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[dust, 3]} /></bufferGeometry>
        <pointsMaterial size={1.1} sizeAttenuation={false} color={body.tint} opacity={.54} transparent depthWrite={false} />
      </points>}
    </group>
    {!solo && labels && <Html center position={[-.86 * orbit, 0, -.51 * orbit]} zIndexRange={[2, 1]}
      style={{ pointerEvents: 'none' }}>
      <span className="sys-label" data-active={active} style={{ color: body.tint }}>{body.name}</span>
    </Html>}
    {!solo && <mesh rotation-x={-Math.PI / 2} onClick={e => {
      if (e.delta < 4) { e.stopPropagation(); select(body) }
    }}>
      <ringGeometry args={[orbit - radius, orbit + radius, 160]} />
      <meshBasicMaterial color={body.tint} side={DoubleSide} transparent opacity={active ? .1 : .018} depthWrite={false} />
    </mesh>}
  </group>
}
