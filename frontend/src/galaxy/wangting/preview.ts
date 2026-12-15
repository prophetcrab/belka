import { listRegions } from '../../api/map.ts'
import { LIGHT_YEARS_PER_UNIT as LY } from '../starField.ts'
import { districtCount, DISTRICT_GAP } from '../../data/districts.ts'
import { partition } from './partition.ts'
import { createScene } from './scene.ts'

async function loadOutline(): Promise<number[][]> {
  const regions = await listRegions()
  const region = regions.find(r => r.region_id === 'wangting')
  if (!region) throw Error('未找到王庭星区')
  return region.vertices
}

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const summary = byId('summary')
const district = byId<HTMLSelectElement>('district')
const slice = byId<HTMLInputElement>('slice')
const gap = byId<HTMLInputElement>('gap')
gap.defaultValue = String(DISTRICT_GAP * 100)
const isolate = byId<HTMLButtonElement>('isolate')
const shuffle = byId<HTMLButtonElement>('shuffle')

async function start() {
  const outline = await loadOutline()
  const count = districtCount('wangting')
  let seed = count
  let model = partition(outline, count, seed)
  let single = false
  const scene = createScene(outline, model.minY, index => {
    district.selectedIndex = index
    refresh()
  })
  const names = model.cells.map((_, i) => '航区 ' + String(i + 1).padStart(3, '0'))
  names.forEach((name, i) => district.add(new Option(name, String(i))))
  summary.textContent = model.cells.length + ' 个航区　·　总体积约 ' + (model.volume * LY ** 3 / 1e12).toFixed(2) + ' 万亿立方光年'
  byId('selection').hidden = document.querySelector('footer')!.hidden = false

  function refresh() {
    const active = district.selectedIndex
    const level = Number(slice.value) / 100
    const ceiling = level * (level < 0 ? -model.minY : model.maxY)
    const shown = scene.update(model.cells, names[active], active, single, ceiling, Number(gap.value) / 100)
    const volume = model.cells[active].volume * LY ** 3 / 1e8
    byId('measure').textContent = '完整体积约 ' + Math.round(volume).toLocaleString('zh-CN') + ' 亿立方光年' + (shown ? '' : ' · 已剖去')
    byId('altitude').textContent = slice.value === '100' ? '全域' : Math.round(ceiling * LY).toLocaleString('zh-CN') + ' 光年'
    byId('distance').textContent = gap.value + '%'
    byId('scheme').textContent = '模拟厚度　·　投影面积 ' + (model.area * LY ** 2 / 1e8).toFixed(2) + ' 亿平方光年　·　种子 ' + seed
    isolate.textContent = single ? '返回全图' : '单独查看'
    slice.disabled = gap.disabled = shuffle.disabled = single
  }
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => {
    button.onclick = () => {
      for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b === button))
      scene.view(button.dataset.view!)
    }
  })
  district.onchange = refresh
  isolate.onclick = () => { single = !single; refresh() }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && single) isolate.click()
  })
  let frame = 0
  slice.oninput = gap.oninput = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(refresh)
  }
  shuffle.onclick = () => {
    model = partition(outline, count, ++seed)
    refresh()
  }
  refresh()
}

start().catch(error => { summary.textContent = error.message; console.error(error) })
