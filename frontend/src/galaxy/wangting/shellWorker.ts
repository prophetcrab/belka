import { partition } from './partition'
import { districtShell } from './shell'
import type { TypedArray } from 'three'

export type ShellInput = { id: string; outline: number[][]; count: number }
export type ShellResult = {
  id: string
  attributes: { name: string; size: number; array: TypedArray }[]
}

// 只传输渲染缓冲，避免复制整个分割结果。
self.onmessage = ({ data }: MessageEvent<ShellInput[]>) => {
  const results: ShellResult[] = []
  const transfer: ArrayBuffer[] = []
  for (const { id, outline, count } of data) {
    try {
      const geometry = districtShell(partition(outline, count).cells)
      const attributes = Object.entries(geometry.attributes).map(([name, attr]) => ({
        name, size: attr.itemSize, array: attr.array,
      }))
      for (const { array } of attributes) transfer.push(array.buffer as ArrayBuffer)
      results.push({ id, attributes })
    } catch (error) {
      console.warn('无法生成航区', id, error)
    }
  }
  self.postMessage(results, { transfer })
}
