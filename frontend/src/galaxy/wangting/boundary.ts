import { BufferGeometry, EdgesGeometry } from 'three'

/** 同一航区的三角形连续。只取命中块的侧壁和剖面，跳过上下表面的采样网格。 */
export function districtBoundary(geometry: BufferGeometry, faceIndex: number) {
  const { position, aCell, aFace } = geometry.attributes
  let start = faceIndex * 3
  const id = aCell.getX(start)
  while (start > 0 && aCell.getX(start - 3) === id) start -= 3
  const indices: number[] = []
  for (let i = start; i < position.count && aCell.getX(i) === id; i += 3) {
    if (aFace.getX(i) !== 0) indices.push(i, i + 1, i + 2)
  }
  const walls = new BufferGeometry()
  walls.setAttribute('position', position)
  walls.setIndex(indices)
  // 合并分割棱柱留下的共面三角形，只显示真实转角。
  return new EdgesGeometry(walls, 3)
}
