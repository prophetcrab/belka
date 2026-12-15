import { Color, Matrix4, Object3D } from 'three'
import type { Structure } from '../../../types/map.ts'
import { structures } from './appearance.ts'

type Shape = 'box' | 'drum' | 'rim' | 'sphere'
type Part = { matrix: Matrix4; color: Color }
export type Batch = { shape: Shape; lit: boolean; parts: Part[] }

const steel = '#526888', dark = '#182940', shell = '#c9d9e7', trim = '#849cba'
const gold = '#dc9749', glass = '#2759a3', white = '#e2f9ff'
const turn = Math.PI * 2

// 在半径 100 的局部坐标里组装。按形状和发光材质合批，星系远景略去细小窗格。
export function stationParts(kind: Structure, detailed: boolean) {
  const light = structures[kind].tint
  const batches = new Map<string, Batch>()
  const obj = new Object3D()
  let yaw = 0
  function part(shape: Shape, color: string, x: number, y: number, z: number,
    w: number, h: number, d: number, lit = false, tilt = 0) {
    const key = shape + Number(lit)
    const batch = batches.get(key) ?? { shape, lit, parts: [] as Part[] }
    obj.position.set(x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw))
    obj.rotation.set(shape === 'rim' ? Math.PI / 2 : 0, yaw, tilt, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    batch.parts.push({ matrix: obj.matrix.clone(), color: new Color(color) })
    batches.set(key, batch)
  }
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number, lit = false, tilt = 0) =>
    part('box', c, x, y, z, w, h, d, lit, tilt)
  const drum = (c: string, y: number, r: number, h: number, lit = false) =>
    part('drum', c, 0, y, 0, r, h, r, lit)
  const rim = (c: string, y: number, r: number, lit = false) =>
    part('rim', c, 0, y, 0, r, r, r, lit)
  function radial(count: number, build: (i: number) => void) {
    for (let i = 0; i < count; i++) {
      yaw = turn * i / count
      build(i)
    }
    yaw = 0
  }
  function mast(x: number, y: number, z: number, h: number) {
    box(trim, x, y + h / 2, z, 1.2, h, 1.2)
    box(light, x, y + h, z, 1.7, 1.7, 1.7, true)
  }
  function hub() {
    drum(dark, 0, 12, 58)
    for (const side of [-1, 1]) {
      drum(steel, 11 * side, 19, 7)
      drum(light, 15 * side, 17, 1.3, true)
      drum(shell, 19 * side, 16, 6)
      drum(trim, 26 * side, 10, 9)
      drum(gold, 31 * side, 7, 2.5)
      drum(steel, 35 * side, 4, 6)
    }
    radial(12, i => {
      box(i % 2 ? trim : shell, 12, 0, 0, 4, 18, 5)
      if (detailed) box(light, 14.1, 0, 0, .5, 9, 1, true)
    })
    mast(0, 38, 0, 19)
  }
  function solar(x: number, y: number, z: number, w: number, d: number) {
    box(steel, x, y, z, w + 1, 1.6, d + 1)
    box(glass, x, y + .4, z, w, 1.5, d)
    for (const s of [-1, 1]) box(gold, x, y + 1, z + d / 2 * s, w, .9, 1)
    if (!detailed) return
    for (let i = -3; i <= 3; i++) box(trim, x + w * i / 8, y + 1.2, z, .42, .22, d)
    for (const s of [-1, 0, 1]) box('#5396ec', x, y + 1.2, z + d * s / 4, w, .2, .3, true)
  }

  if (kind === '太空港') {
    hub()
    rim(trim, 0, 48)
    rim(light, 1, 47, true)
    radial(6, () => {
      box(steel, 48, 0, 0, 68, 7, 10)
      box(shell, 31, 3, 0, 26, 3, 8)
      box(dark, 71, 0, 0, 30, 6, 23)
      box(trim, 72, 3, 0, 27, 1, 15)
      for (const s of [-1, 1]) {
        box(shell, 73, 3, s * 10, 35, 8, 5)
        box(light, 75, 7.2, s * 10, 23, .6, 2, true)
        box(steel, 54, 3, s * 9, 7, 14, 7)
        mast(54, 10, s * 9, 9)
        if (detailed) for (let i = 0; i < 5; i++) box(white, 61 + i * 5, 4, s * 5, 2.5, .5, .7, true)
      }
      if (detailed) {
        for (const s of [-1, 1]) {
          box(dark, 90.5, 3, s * 10, 1, 6, 4)
          box(light, 91, 4, s * 10, 1, 1, 3, true)
          for (let j = 0; j < 5; j++) {
            box(steel, 59 + j * 6, 2, s * 12.6, 5, 5, .5)
            box(white, 59 + j * 6, 3, s * 13, 3, 1, .5, true)
          }
        }
        box(dark, 70, 3.6, 0, 18, .3, 8)
        box(gold, 70, 3.9, 0, 13, .3, .6)
      }
      box(gold, 50, 6, 0, 7, 4, 10)
      box(light, 31, 5, 0, 15, .7, 2, true)
    })
  } else if (kind === '居住体') {
    hub()
    radial(8, () => {
      box(steel, 43, 0, 0, 62, 5, 7)
      box(shell, 41, 3, 0, 56, 2, 4)
      box(light, 42, 4, 0, 29, .8, 1, true)
    })
    for (const side of [-1, 1]) {
      rim(shell, side * 7, 82)
      rim(light, side * 4, 89, true)
      rim(trim, side * 7, 71)
    }
    radial(64, i => {
      box(i % 4 ? steel : shell, 80, 0, 0, 17, 14, 7.7)
      box(i % 3 ? '#489478' : '#67b7c4', 79, 7, 0, 9, 1.2, 7.9)
      box(white, 88.6, 0, 0, .6, 1.8, 5, true)
      if (!detailed) return
      const height = 4 + i * 13 % 12
      box(trim, 74, 8 + height / 2, 0, 3, height, 4)
      box(light, 74, 7 + height, 0, 3.2, 1.3, 4.2, true)
      box(shell, 84, 9, -1, 3, 4, 3)
    })
  } else if (kind === '海军舰队基地') {
    box(dark, 0, 0, 0, 34, 20, 174)
    box(steel, 0, 10, 0, 22, 9, 150)
    box(trim, 0, 16, -23, 26, 8, 44)
    box(shell, 0, 26, -27, 15, 18, 22)
    box(dark, 0, 37, -26, 30, 7, 17)
    box(light, 0, 38, -26, 31, 1.6, 18, true)
    box(steel, 0, 42, -26, 24, 4, 12)
    for (const s of [-1, 1]) {
      mast(s * 8, 44, -26, s > 0 ? 20 : 12)
      box(light, s * 7, 15, 38, 1.8, 1, 64, true)
      box(steel, s * 57, 0, 0, 12, 14, 136)
      box(steel, 0, 0, s * 86, 36, 21, 4)
      box(dark, 0, -1, s * 88, 29, 15, 2)
      box(light, 0, 7, s * 89, 25, 1.3, 1, true)
      if (detailed) {
        for (let j = -2; j <= 2; j++) {
          box(trim, j * 5.3, -1, s * 89, 1, 13, 1)
          box(white, j * 5.3, -8.5, s * 89, 2, .8, 1, true)
        }
        for (let j = -3; j <= 3; j++) {
          box(shell, s * 12, 14, 39 + j * 10, 3.2, 2, 9)
          box(trim, 0, 14.6, 39 + j * 10, 8, .7, 8.5)
          box(white, 0, 15, 39 + j * 10, 1.5, .3, 5, true)
        }
        box(trim, s * 8, 28, -26, 5, 4, 19)
        box(light, s * 10.5, 28, -26, 1, 1.2, 16, true)
        for (let j = -2; j <= 2; j++) box(white, s * 10, 19, -23 + j * 7, 6, 1, 3, true)
      }
      for (let i = -2; i <= 2; i++) {
        const z = i * 30
        box(steel, s * 34, 0, z, 40, 9, 8)
        box(trim, s * 57, 4, z, 18, 12, 22)
        box(dark, s * 57, 10, z, 16, 4, 12)
        box(light, s * 57, 12, z, 11, 1, 2.3, true)
        box(shell, s * 17, 7, z, 12, 9, 21)
        if (detailed) for (let j = -2; j <= 2; j++) {
          box(dark, s * 17, 12, z + j * 3.5, 9, 1, 1.6)
          box(white, s * 65, 2, z + j * 3.5, 2, 2, 1, true)
        }
      }
    }
  } else if (kind === '轨道船坞') {
    for (const s of [-1, 1]) {
      box(steel, s * 43, -10, 0, 9, 13, 157)
      box(light, s * 39, -4, 0, 2, 2, 149, true)
      for (let i = -3; i <= 3; i++) {
        const z = i * 24
        box(trim, s * 42, 5, z, 6, 61, 7)
        box(gold, s * 35, 34, z, 21, 6, 9)
        box(white, s * 26, 30, z, 3, 2, 7, true)
        box(shell, s * 43, 3, z, 13, 14, 12)
        box(steel, s * 31, -30, z, 34, 6, 7, false, s * .55)
        box(gold, s * 10, -38, z, 23, 6, 7)
        if (detailed) {
          for (let j = -2; j <= 2; j++) box(dark, s * 43, j * 2.2 + 3, z, 14, .9, 9)
          box(dark, s * 36, 37, z, 15, 1, 7)
          box(light, s * 36, 38, z, 12, 1, 2, true)
          box(steel, s * 43, 21, z, 9, 11, 10)
          box(white, s * 43, 21, z, 9.3, 1.6, 10.3, true)
          box(trim, s * 38, -21, z, 9, 8, 11)
          box(white, s * 33, -21, z, 1, 3, 7, true)
        }
      }
    }
    box(dark, 0, -40, 0, 20, 7, 153)
  } else if (kind === '恒星能源站') {
    hub()
    part('sphere', light, 0, 0, 0, 22, 22, 22, true)
    rim(gold, 0, 27)
    radial(4, () => {
      box(gold, 55, 0, 0, 73, 3, 4)
      for (const side of [-1, 1]) {
        solar(64, 0, 15 * side, 57, 23)
        box(shell, 35, 0, 13 * side, 3, 4, 28)
        box(light, 90, 2, 15 * side, 1, 1, 20, true)
      }
    })
  } else {
    hub()
    drum(steel, 0, 28, 9)
    drum(dark, 5, 38, 4)
    for (const s of [-1, 1]) solar(62 * s, -19, 0, 51, 28)
    box(trim, 0, -19, 0, 103, 4, 5)
    // 抛物面反射镜的分瓣和馈源支架。
    radial(detailed ? 48 : 24, i => {
      const step = turn / (detailed ? 48 : 24)
      for (let j = 0; j < 5; j++) {
        const r = 21 + 10 * j
        box(i % 3 ? shell : trim, 5 + r, 5 + .0062 * r * r, 0, 12, 1.6, (r + 4) * step, false, r * .0106)
      }
      if (i % (detailed ? 12 : 6) === 0) box(steel, 32, 45, 0, 71, 1.5, 1.5, false, -.48)
    })
    rim(light, 32, 71, true)
    drum(steel, 62, 6, 11)
    drum(light, 68, 5, 2, true)
    mast(0, 69, 0, 10)
  }
  return [...batches.values()]
}
