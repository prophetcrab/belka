// GLB 文件以地心为原点，半径单位为千公里。环系内部使用同一套局部坐标。
export const royalRadii = { sea: 6.4, city: 6.8, orbit: 140 }
export const ringLayout = { inner: 1.49, outer: 2.31, heartY: 1.69, edge: 2.46 }
export const orbitParts = ['人工内星环', '人工外星环', '永恒之心'] as const
export type OrbitPart = typeof orbitParts[number]

// 森特姆斯十二座城的位置对应正二十面体的顶点，前十座分列两条纬圈。
export const fortressRadius = 4.2
export const fortressSites = Array.from({ length: 12 }, (_, index): [number, number, number] => {
  if (index > 9) return [0, index === 10 ? 1 : -1, 0]
  const angle = (index % 5 * 2 + (index < 5 ? 0 : 1)) * Math.PI / 5
  const y = (index < 5 ? 1 : -1) / Math.sqrt(5)
  return [2 * Math.sin(angle) / Math.sqrt(5), y, 2 * Math.cos(angle) / Math.sqrt(5)]
})
