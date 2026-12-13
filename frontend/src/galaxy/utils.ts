import * as THREE from 'three'

// 纹理缓存
// ═══════════════════════════════════════════

const _texCache = new Map<string, THREE.Texture>()

/** 创建径向渐变 Canvas 纹理（带缓存） */
export function createGlowTexture(
  key: string,
  size: number,
  stops: [number, string][],
): THREE.Texture {
  const cached = _texCache.get(key)
  if (cached) return cached

  const c = document.createElement('canvas')
  c.width = size; c.height = size
  const ctx = c.getContext('2d')!
  const half = size / 2
  const g = ctx.createRadialGradient(half, half, 0, half, half, half)
  for (const [offset, color] of stops) g.addColorStop(offset, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  _texCache.set(key, tex)
  return tex
}

/** 16px 顶点标记点纹理 */
export function dotTex16(): THREE.Texture {
  return createGlowTexture('dot16', 16, [
    [0, 'rgba(255,255,255,1)'],
    [0.1, 'rgba(255,255,255,0.8)'],
    [0.4, 'rgba(255,255,255,0.2)'],
    [1, 'rgba(0,0,0,0)'],
  ])
}

/** 32px 顶点标记点纹理（编辑器用，更锐利） */
export function dotTex32(): THREE.Texture {
  return createGlowTexture('dot32', 32, [
    [0, 'rgba(255,255,255,1)'],
    [0.06, 'rgba(255,255,255,1)'],
    [0.15, 'rgba(255,255,255,0.6)'],
    [0.3, 'rgba(255,255,255,0.15)'],
    [0.5, 'rgba(255,255,255,0.02)'],
    [1, 'rgba(0,0,0,0)'],
  ])
}

/** 32px 编辑器光晕纹理（更大更亮） */
export function haloTex32Bright(): THREE.Texture {
  return createGlowTexture('halo32bright', 32, [
    [0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(255,255,255,1)'],
    [0.45, 'rgba(255,255,255,0.5)'],
    [0.7, 'rgba(255,255,255,0.08)'],
    [1, 'rgba(0,0,0,0)'],
  ])
}

/** 128px 伴星系辉光纹理 */
export function glowTex128(): THREE.Texture {
  return createGlowTexture('glow128', 128, [
    [0, 'rgba(255,255,255,1)'],
    [0.03, 'rgba(255,255,255,0.9)'],
    [0.12, 'rgba(255,255,255,0.55)'],
    [0.3, 'rgba(255,255,255,0.15)'],
    [0.6, 'rgba(255,255,255,0.02)'],
    [1, 'rgba(255,255,255,0)'],
  ])
}

// ═══════════════════════════════════════════
// 世界恒星位置偏移
// ═══════════════════════════════════════════

/** 多恒星系统的位置偏移（1-4 颗星） */
export const STAR_OFFSETS: [number, number][][] = [
  [[0, 0]],
  [[-0.06, 0], [0.06, 0]],
  [[0, 0], [-0.08, -0.04], [0.08, -0.04]],
  [[-0.06, -0.04], [0.06, -0.04], [-0.06, 0.04], [0.06, 0.04]],
]
