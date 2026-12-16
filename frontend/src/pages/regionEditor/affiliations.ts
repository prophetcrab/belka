import type { World } from '../../types/map.ts'
import type { EditorData } from './editorData.ts'

export type Affiliation = { name: string; path: string; children: Affiliation[] }
export type AffiliationSource = Pick<EditorData, 'nations' | 'worlds'>

// 沿用世界、天体和城市的文本字段，单层归属可以直接作为根节点。
export function affiliationParts(path: string) {
  return path.split('-').map(part => part.trim()).filter(Boolean)
}

export function affiliationLabel(path: string) {
  return affiliationParts(path).join(' › ')
}

export function affiliationTree({ nations, worlds }: AffiliationSource, draft: World) {
  const roots: Affiliation[] = []
  const nodes = new Map<string, Affiliation>()
  function add(value: string) {
    let children = roots
    let path = ''
    for (const name of affiliationParts(value)) {
      path = path ? path + '-' + name : name
      let node = nodes.get(path)
      if (!node) {
        node = { name, path, children: [] }
        children.push(node)
        nodes.set(path, node)
      }
      children = node.children
    }
  }

  function visit(world: World) {
    add(world.affiliation)
    for (const planet of world.planets) {
      for (const body of [planet, ...planet.satellites]) {
        add(body.affiliation)
        for (const city of body.cities) add(city.affiliation)
      }
    }
  }

  for (const nation of nations) add(nation.name)
  for (const group of Object.values(worlds)) group.forEach(visit)
  visit(draft)
  return roots
}
