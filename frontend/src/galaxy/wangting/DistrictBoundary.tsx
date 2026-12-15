import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { GreaterDepth, LineBasicMaterial, LineDashedMaterial, LineSegments, type BufferGeometry } from 'three'
import { districtBoundary } from './boundary'
import type { DistrictHover } from './hover'

interface Props {
  geometry: BufferGeometry
  hover: DistrictHover
  selected?: number
}

/** 只为当前指到的航区显示完整体积。前棱实线、背棱虚线，共用一份几何。 */
export default function DistrictBoundary({ geometry, hover, selected = -1 }: Props) {
  const lines = useMemo(() => {
    const front = new LineSegments(undefined, new LineBasicMaterial({
      color: '#fff6dc', transparent: true, opacity: .88, depthWrite: false,
    }))
    const back = new LineSegments(front.geometry, new LineDashedMaterial({
      color: '#ffedc3', transparent: true, opacity: .35, depthFunc: GreaterDepth,
      depthWrite: false, dashSize: .018, gapSize: .013,
    }))
    front.renderOrder = 6
    back.renderOrder = 5
    front.visible = back.visible = false
    return { front, back, id: -1 }
  }, [geometry])

  useEffect(() => () => {
    lines.front.geometry.dispose()
    lines.front.material.dispose()
    lines.back.material.dispose()
  }, [lines])

  useFrame(() => {
    const { front, back } = lines
    const id = hover.index
    front.visible = back.visible = id >= 0 && id !== selected
    if (!front.visible || id === lines.id) return
    const boundary = districtBoundary(geometry, hover.faceIndex)
    front.geometry.dispose()
    front.geometry = back.geometry = boundary
    back.computeLineDistances()
    lines.id = id
  })

  return <>
    <primitive object={lines.back} />
    <primitive object={lines.front} />
  </>
}
