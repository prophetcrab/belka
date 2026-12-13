/** 分开描述主序星的光谱型和演化阶段。温度为代表值（K），光度以太阳为单位。
 *  视觉采样的是能分辨的光源，尺寸和权重经过压缩，不代表星系中的真实数目比例。
 */
interface StarClass {
  tempK: number
  lum: number
  size: [number, number]
}

const classes = {
  // O 至 M 型主序星，光度级 V
  O: { tempK: 38900, lum: 100000, size: [6, 9.5] },
  B: { tempK: 17000, lum: 1000, size: [4.4, 7] },
  A: { tempK: 8700, lum: 40, size: [2.6, 4.2] },
  F: { tempK: 6700, lum: 2.5, size: [2, 3.2] },
  G: { tempK: 5770, lum: 1, size: [1.6, 2.5] },
  K: { tempK: 4450, lum: 0.3, size: [1.65, 2.4] },
  M: { tempK: 3100, lum: 0.03, size: [1.45, 2.2] },
  // 红巨星、红超巨星、蓝超巨星、白矮星和行星状星云的高温裸核
  RG: { tempK: 3820, lum: 120, size: [4, 6.4] },
  RSG: { tempK: 3550, lum: 80000, size: [5.4, 8.5] },
  BSG: { tempK: 22500, lum: 300000, size: [7, 10.5] },
  WD: { tempK: 13000, lum: 0.003, size: [1.15, 1.7] },
  CSPN: { tempK: 90000, lum: 1800, size: [1.5, 2.3] },
} satisfies Record<string, StarClass>

type StarId = keyof typeof classes

// ── 黑体色温 → RGB（Tanner Helland 近似），比手挑颜色更可信 ──
function blackbodyRGB(tempK: number): [number, number, number] {
  const t = tempK / 100
  let r: number
  let g: number
  let b: number

  if (t <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(t) - 161.1195681661
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492)
    b = 255
  }

  const clamp = (v: number) => Math.max(0, Math.min(255, v)) / 255
  return [clamp(r), clamp(g), clamp(b)]
}

// 在建表时完成色温和相对亮度的转换，粒子循环只查累计分布。
function distribution(weights: Partial<Record<StarId, number>>) {
  let total = 0
  const bins = (Object.keys(weights) as StarId[]).map(id => {
    const c = classes[id]
    total += weights[id]!
    const [r, g, b] = blackbodyRGB(c.tempK)
    const light = Math.max(0.13, Math.min(1.6, 0.36 + 0.22 * Math.log10(c.lum)))
    return {
      id, end: total, r: r * light, g: g * light, b: b * light,
      min: 0.46 * c.size[0], spread: 0.46 * (c.size[1] - c.size[0]),
    }
  })
  return (random: number) => {
    const target = random * total
    for (const bin of bins) if (target < bin.end) return bin
    return bins[bins.length - 1]
  }
}

export const pickStar = {
  thin: distribution({ B: 1, A: 12, F: 60, G: 180, K: 320, M: 460, WD: 12, RG: 10 }),
  thick: distribution({ F: 10, G: 130, K: 320, M: 490, WD: 25, RG: 18 }),
  bulge: distribution({ F: 12, G: 80, K: 250, M: 560, WD: 18, RG: 60 }),
  halo: distribution({ G: 110, K: 310, M: 520, WD: 36, RG: 24 }),
  young: distribution({ O: 0.5, B: 13, A: 76, F: 200, G: 310, K: 190, M: 180, BSG: 0.18, RSG: 0.26 }),
  beacon: distribution({ O: 2, B: 10, BSG: 1, RSG: 1 }),
  ionizing: distribution({ O: 3, BSG: 1 }),
  illuminating: distribution({ B: 2, A: 1 }),
  stellarCore: distribution({ CSPN: 1 }),
}
