import * as THREE from 'three'
import { randomStream } from './starField.ts'

// 四个尺度共用一个无缝的 64³ 单通道体素格。CPU 上只合成一次，旋转和流动均在 GPU 上更新。
export const RESOLUTION = 64
export const HALF_HEIGHT = 0.48
let density: Uint8Array<ArrayBuffer> | undefined

export function gasDensity() {
  if (density) return density
  const random = randomStream(4567)
  const n = RESOLUTION
  const field = new Float32Array(n ** 3)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  for (let cells = 5, amplitude = 0.68; cells <= n; cells *= 2, amplitude *= 0.58) {
    const grid = Float32Array.from({ length: cells ** 3 }, () => random() - 0.5)
    // 边界按周期取样，跨越重复纹理边缘时密度与斜率均连续。
    const axis = Array.from({ length: n }, (_, i) => {
      const q = i * cells / n, a = Math.floor(q), t = q - a
      return { a, b: (a + 1) % cells, t: t * t * (3 - 2 * t) }
    })
    let index = 0
    for (const z of axis) {
      for (const y of axis) {
        const aa = (z.a * cells + y.a) * cells, ab = (z.a * cells + y.b) * cells
        const ba = (z.b * cells + y.a) * cells, bb = (z.b * cells + y.b) * cells
        for (const x of axis) {
          const a = mix(mix(grid[aa + x.a], grid[aa + x.b], x.t), mix(grid[ab + x.a], grid[ab + x.b], x.t), y.t)
          const b = mix(mix(grid[ba + x.a], grid[ba + x.b], x.t), mix(grid[bb + x.a], grid[bb + x.b], x.t), y.t)
          field[index++] += mix(a, b, z.t) * amplitude
        }
      }
    }
  }
  density = new Uint8Array(n ** 3)
  for (let i = 0; i < field.length; i++) {
    density[i] = Math.round(255 * Math.max(0, Math.min(1, 0.5 + 1.45 * field[i])))
  }
  return density
}

export function createGasVolume() {
  const texture = new THREE.Data3DTexture(gasDensity(), RESOLUTION, RESOLUTION, RESOLUTION)
  texture.name = '银河 · 星际介质'
  texture.format = THREE.RedFormat
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}
