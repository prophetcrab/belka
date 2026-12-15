import { useEffect, useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { buildDistrictGeometry } from './geometry'
import { districtMap } from './map'
import { useDistrictHover } from './useDistrictHover'
import DistrictBoundary from './DistrictBoundary'
import type { ReadoutRef } from './DistrictReadout'
import { editorVertex, editorFragment } from './shellShaders'

interface Props {
  regionId: string
  name: string
  readout: ReadoutRef
  outline: number[][]
  active?: number
  section?: boolean
  onPick?: (index: number) => void
}

export default function DistrictVolume({ regionId, name, readout, outline, active = -1, section = false, onPick }: Props) {
  const model = useMemo(() => {
    if (outline.length < 3) return null
    try {
      return districtMap(regionId, outline, section)
    } catch (error) {
      // 编辑星区时，未完成的轮廓暂时可能不构成封闭区域。
      console.warn(regionId, '暂时无法分块', error)
      return null
    }
  }, [regionId, outline, section])
  const hover = useDistrictHover(model?.mesh, !!onPick, readout, name)
  const selected = useMemo(() => {
    const cell = model?.cells[active]
    return cell && buildDistrictGeometry([cell], 0, false, section ? 0 : Infinity)
  }, [model, active, section])

  useEffect(() => () => { model?.mesh.dispose(); model?.wire.dispose() }, [model])
  useEffect(() => () => { selected?.mesh.dispose(); selected?.wire.dispose() }, [selected])
  if (!model) return null

  function pick(event: ThreeEvent<MouseEvent>) {
    if (!model || event.faceIndex == null || event.delta >= 5) return
    event.stopPropagation()
    onPick?.(model.ids[event.faceIndex])
  }

  return (
    <group renderOrder={2}>
      {/* 先仅写最近面的深度，再着色。星光能透过表层，背面和内部共面边界不会层层叠亮。 */}
      <mesh geometry={model.mesh}>
        <meshBasicMaterial transparent colorWrite={false} depthWrite polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      <mesh geometry={model.mesh} renderOrder={1} {...hover.handlers} onClick={onPick ? pick : undefined}>
        <shaderMaterial transparent vertexColors depthWrite={false} uniforms={hover.uniforms}
          vertexShader={editorVertex} fragmentShader={editorFragment} />
      </mesh>
      <lineSegments geometry={model.wire} renderOrder={2}>
        <lineBasicMaterial transparent vertexColors opacity={0.65} depthWrite={false} />
      </lineSegments>
      {selected && <>
        <mesh geometry={selected.mesh} renderOrder={3}>
          <meshBasicMaterial transparent vertexColors opacity={0.76} depthWrite={false} />
        </mesh>
        <lineSegments geometry={selected.wire} renderOrder={4}>
          <lineBasicMaterial transparent color="#ffcf79" opacity={0.92} depthTest={false} depthWrite={false} />
        </lineSegments>
      </>}
      {onPick && <DistrictBoundary geometry={model.mesh} hover={hover.current} selected={active} />}
    </group>
  )
}
