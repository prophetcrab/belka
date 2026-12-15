import { randomStream } from '../../../galaxy/starField.ts'
import { minerals } from './appearance.ts'
import type { BeltBody } from './layout.ts'

// 固定种子让切换预览、改名和调整密度时，已有碎石不会重新洗牌。
export function beltRocks(body: BeltBody) {
  const { belt } = body
  const random = randomStream(3107 + body.index * 117)
  const colors = minerals[belt.material]
  const count = Math.round((180 + 14 * belt.density) * Math.min(2.5, .65 + body.orbit / 9))
  return Array.from({ length: count }, () => {
    const angle = random() * Math.PI * 2
    const offset = (random() + random() - 1) * .87 + Math.sin(angle * 3) * .06
    const distance = body.orbit + body.radius * offset
    const size = .009 + .058 * random() ** 3
    return {
      x: distance * Math.cos(angle), z: distance * Math.sin(angle),
      y: (random() + random() - 1) * body.radius * .41,
      size, axis: random() * Math.PI, color: colors[Math.floor(random() * colors.length)],
    }
  })
}
