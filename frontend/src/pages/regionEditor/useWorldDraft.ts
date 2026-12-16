import { useMemo, useState } from 'react'
import type { AsteroidBelt, Planet, Satellite, World, WorldStar } from '../../types/map'
import { ROYAL_WORLD } from '../../data/worldOptions'
import { emptyBelt, emptyPlanet, emptySatellite, emptyStar, removePlanet, royalWorld, samplePlanets } from './worldDraft'
import { layoutSystem, systemOverview } from './system/layout'

export function useWorldDraft(world: World) {
  const [initial] = useState(() => world.stars.length ? world : { ...world, stars: [emptyStar()] })
  const [draft, setDraft] = useState(initial)
  const { stars, planets, belts } = draft
  const overview = useMemo(() => systemOverview({ stars, planets, belts }), [stars, planets, belts])
  const [active, setActive] = useState(() => {
    if (overview) return ''
    const index = initial.planets.findIndex(p => p.type === ROYAL_WORLD)
    return index < 0 ? '' : 'p' + index
  })
  const [info, setInfo] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<'discard' | 'remove' | null>(null)
  const system = useMemo(() => layoutSystem({ stars, planets, belts }), [stars, planets, belts])
  const selected = system.bodies.find(body => body.id === active)
  const planetIndex = selected?.parent ?? (selected?.kind === 'planet' ? selected.index : -1)
  const planet = planets[planetIndex]
  const moon = selected?.kind === 'moon'
  const body = moon ? planet?.satellites[selected.index] : planet
  const canRemove = selected && (selected.kind !== 'star' || stars.length > 1)

  function select(id: string) {
    setActive(id)
    setInfo(false)
    setConfirm(null)
  }

  function patch(values: Partial<World>) {
    setError('')
    setDraft(prev => ({ ...prev, ...values }))
  }

  function updateStar(star: WorldStar) {
    patch({ stars: stars.map((s, i) => i === selected?.index ? star : s) })
  }

  function updatePlanet(change: Partial<Planet>) {
    patch({ planets: planets.map((p, i) => i === planetIndex ? { ...p, ...change } : p) })
  }

  function updateBody(change: Partial<Satellite>) {
    if (moon) updatePlanet({ satellites: planet.satellites.map((s, i) => i === selected.index ? { ...s, ...change } : s) })
    else updatePlanet(change)
  }

  function changeBelt(change: Partial<AsteroidBelt>) {
    patch({ belts: belts.map((b, i) => i === selected?.index ? { ...b, ...change } : b) })
  }

  function addPlanet(preset?: 'station' | 'royal') {
    const next = preset === 'royal' ? royalWorld() : emptyPlanet()
    if (preset === 'station') {
      next.type = '人工构造体'
      next.structure = '太空港'
    }
    patch({ planets: [...planets, next] })
    select('p' + planets.length)
  }

  function addMoon(next = emptySatellite()) {
    updatePlanet({ satellites: [...planet.satellites, next] })
    select('p' + planetIndex + 'm' + planet.satellites.length)
  }

  function remove() {
    if (!canRemove) return
    const { kind, index } = selected
    if (kind === 'star') patch({ stars: stars.filter((_, i) => i !== index) })
    if (kind === 'planet') patch(removePlanet(draft, index))
    if (kind === 'belt') patch({ belts: belts.filter((_, i) => i !== index) })
    if (kind === 'moon') updatePlanet({ satellites: planet.satellites.filter((_, i) => i !== index) })
    select(moon ? 'p' + planetIndex : '')
  }

  function shift(delta: number) {
    const next = [...planets]
    const to = planetIndex + delta
    next.splice(to, 0, ...next.splice(planetIndex, 1))
    patch({ planets: next })
    select('p' + to)
  }

  function addStar() {
    patch({ stars: [...stars, emptyStar()] })
    select('s' + stars.length)
  }

  function addBelt() {
    patch({ belts: [...belts, emptyBelt(planets.length)] })
    select('b' + belts.length)
  }

  return {
    draft, dirty: draft !== initial, system, overview, active, selected, select, planetIndex, moon, body, canRemove,
    info, setInfo, error, setError, confirm, setConfirm, patch, updateStar, updateBody, changeBelt,
    addStar, addPlanet, addMoon, addBelt, remove, shift, addSamples: () => patch({ planets: samplePlanets() }),
  }
}
