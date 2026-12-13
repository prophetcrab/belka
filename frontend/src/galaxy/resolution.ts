/** 像素压力只影响 3D 场景，文字和工具栏使用原生分辨率。 */
export const MAX_DPR = 1.75

export function resolutionLimit(limit: number, dpr: number, shortSide: number, fps: number) {
  // 在小窗口和手机上保留至少 1 倍清晰度。大窗口的短边尽量保留 680 个像素。
  const floor = Math.min(1, Math.max(0.8, 680 / Math.max(shortSide, 1)))
  if (fps < 32) return Math.max(floor, dpr * 0.8)
  if (fps > 54) return Math.min(MAX_DPR, limit * 1.16)
  return Math.max(floor, limit)
}
