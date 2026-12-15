import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, InstancedMesh } from 'three'
import type { Structure } from '../../../types/map'
import { stationParts, type Batch } from './station'

function Modules({ batch }: { batch: Batch }) {
  const mesh = useRef<InstancedMesh>(null)
  const { shape, lit, parts } = batch
  useLayoutEffect(() => {
    const instances = mesh.current!
    parts.forEach((p, i) => {
      instances.setMatrixAt(i, p.matrix)
      instances.setColorAt(i, p.color)
    })
    instances.instanceMatrix.needsUpdate = true
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true
    instances.computeBoundingSphere()
  }, [parts])
  return <instancedMesh ref={mesh} args={[undefined, undefined, parts.length]}>
    {shape === 'box' && <boxGeometry />}
    {shape === 'drum' && <cylinderGeometry args={[1, 1, 1, 24]} />}
    {shape === 'rim' && <torusGeometry args={[1, .018, 8, 112]} />}
    {shape === 'sphere' && <sphereGeometry args={[1, 32, 24]} />}
    {lit ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial metalness={.32} roughness={.54} />}
  </instancedMesh>
}

export default function StationModel({ kind, playing, solo }: { kind: Structure; playing: boolean; solo: boolean }) {
  const batches = useMemo(() => stationParts(kind, solo), [kind, solo])
  const root = useRef<Group>(null)
  useFrame((_, dt) => {
    if (playing && root.current) root.current.rotation.y += Math.min(dt, .06) * .095
  })
  return <group rotation={[.25, 0, -.12]}>
    <group ref={root} scale={.01} rotation-y={-.56}>
      {batches.map(batch => <Modules key={batch.shape + Number(batch.lit)} batch={batch} />)}
    </group>
  </group>
}
