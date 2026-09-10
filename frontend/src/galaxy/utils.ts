import * as THREE from 'three'

// ═══════════════════════════════════════════
// 数学工具
// ═══════════════════════════════════════════

/** 计算多边形的有符号面积（正数 = 逆时针，负数 = 顺时针） */
export function signedArea(pts: [number, number][]): number {
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i]
    const [x2, z2] = pts[(i + 1) % pts.length]
    area += (x2 - x1) * (z2 + z1)
  }
  return area
}

/** 随机数 [min, max) */
export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

// ═══════════════════════════════════════════
// 恒星色分布
// ═══════════════════════════════════════════

/** 明亮恒星的色温分布（蓝白主导，用于 SkySphere 亮星） */
export function stellarColor(): THREE.Color {
  const r = Math.random()
  if (r < 0.50) return new THREE.Color('#f0f2ff')   // 蓝白
  if (r < 0.65) return new THREE.Color('#d0e0ff')   // 浅蓝
  if (r < 0.78) return new THREE.Color('#ffe8c0')   // 黄白
  if (r < 0.90) return new THREE.Color('#ffb060')   // 橙
  return new THREE.Color('#ff7040')                   // 橙红
}

/** 螺旋臂恒星的色温分布（白色主导，用于 SpiralArms） */
export function stellarColorWarm(): THREE.Color {
  const r = Math.random()
  if (r < 0.60) return new THREE.Color('#f6f8ff') // 白（主导）
  if (r < 0.68) return new THREE.Color('#b0c0ff') // 蓝（少量）
  if (r < 0.83) return new THREE.Color('#ffe8c8') // 黄白
  if (r < 0.93) return new THREE.Color('#ffb060') // 橙
  return new THREE.Color('#ff7040')                 // 橙红
}

// ═══════════════════════════════════════════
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

/** 32px 星区顶点标记纹理 */
export function dotTex32Soft(): THREE.Texture {
  return createGlowTexture('dot32soft', 32, [
    [0, 'rgba(255,255,255,1)'],
    [0.1, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,255,255,0.3)'],
    [0.6, 'rgba(255,255,255,0.05)'],
    [1, 'rgba(0,0,0,0)'],
  ])
}

/** 32px 光晕纹理（世界光点用） */
export function haloTex32(): THREE.Texture {
  return createGlowTexture('halo32', 32, [
    [0, 'rgba(255,255,255,1)'],
    [0.05, 'rgba(255,255,255,1)'],
    [0.12, 'rgba(255,255,255,0.7)'],
    [0.25, 'rgba(255,255,255,0.2)'],
    [0.5, 'rgba(255,255,255,0.03)'],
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

/** 128px 银心辉光纹理 */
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

/** 128px 十字衍射光芒纹理（盘面英雄亮星用）：中心光点 + 十字光芒 */
export function spikeTex128(): THREE.Texture {
  const cached = _texCache.get('spike128')
  if (cached) return cached

  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const half = size / 2

  // 中心光点
  const g = ctx.createRadialGradient(half, half, 0, half, half, half * 0.4)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.5)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  // 十字光芒（水平 + 垂直细条）
  ctx.globalCompositeOperation = 'lighter'
  const spike = (rotate: number) => {
    ctx.save()
    ctx.translate(half, half)
    ctx.rotate(rotate)
    const lg = ctx.createLinearGradient(-half, 0, half, 0)
    lg.addColorStop(0, 'rgba(255,255,255,0)')
    lg.addColorStop(0.5, 'rgba(255,255,255,0.85)')
    lg.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = lg
    ctx.fillRect(-half, -1.5, size, 3)
    ctx.restore()
  }
  spike(0)
  spike(Math.PI / 2)

  const tex = new THREE.CanvasTexture(c)
  _texCache.set('spike128', tex)
  return tex
}

/** 星空精灵纹理 */
export function spriteTex32(): THREE.Texture {
  return createGlowTexture('sprite32', 32, [
    [0, 'rgba(255,255,255,1)'],
    [0.08, 'rgba(255,255,255,0.85)'],
    [0.25, 'rgba(255,255,255,0.4)'],
    [0.5, 'rgba(255,255,255,0.08)'],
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
