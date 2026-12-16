import type { CSSProperties } from 'react'
import type { SpacePoint, World } from '../../types/map'
import { STAR_COLORS } from '../../styles/worldPalette'
import { projectWorld } from '../regionEditor/positionInDistrict'
import type { DistrictLens } from './districtCamera'
import { wheelFactor } from './mapGeometry'

type Props = {
  world: World
  point: SpacePoint
  lens: DistrictLens
  zoomBy: (factor: number) => void
  enter: (world: World) => void
  disabled?: boolean
}

export default function WorldMarker({ world, point, lens, zoomBy, enter, disabled }: Props) {
  const screen = projectWorld(lens, point)
  if (!screen || screen.left < 0 || screen.top < 0 || screen.left > lens.width || screen.top > lens.height) return null
  const primary = world.stars[0]
  const color = primary?.color || STAR_COLORS[primary?.type] || '#ffdd9e'
  return (
    <button className="atlas-world-pin" style={{ ...screen, '--sun': color } as CSSProperties}
      disabled={disabled} aria-label={world.name} title={'双击进入' + world.name + '的星系图'}
      data-above={screen.top > lens.height - 86} data-side={screen.left < 90 ? 'left' : screen.left > lens.width - 90 ? 'right' : undefined}
      onWheel={event => zoomBy(wheelFactor(event.nativeEvent, lens.height))}
      onClick={event => {
        if (event.detail === 0 || matchMedia('(pointer: coarse)').matches) enter(world)
      }}
      onDoubleClick={() => enter(world)}>
      <i className="atlas-sun" />
      {world.stars.slice(1, 4).map((star, i) => <i key={i} className="atlas-companion"
        style={{ color: star.color || STAR_COLORS[star.type], transform: 'rotate(' + (i * 115 - 30) + 'deg) translateX(12px)' }} />)}
      <span>{world.name}<small>{world.stars.length} 恒星 · {world.planets.length} 行星</small></span>
    </button>
  )
}
