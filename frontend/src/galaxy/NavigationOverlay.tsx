import { listDrawnDistricts, listRoutes, listNations } from '../api/map'
import { useResource } from '../hooks/useResource'
import MapShape from './MapShape'

function hue(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (Math.imul(31, h) + name.charCodeAt(i)) | 0
  return ((h % 360) + 360) % 360
}

export default function NavigationOverlay({ kind, filter }: {
  kind: 'district' | 'route'
  filter: string[]
}) {
  const { data } = useResource(kind === 'district' ? listDrawnDistricts : listRoutes)
  return Object.entries(data ?? {}).map(([id, entries]) => {
    if (filter.length && !filter.includes(id)) return null
    return entries.map(({ name, drawn, vertices }, index) => {
      if (!drawn || !vertices || vertices.length < (kind === 'route' ? 2 : 3)) return null
      const h = hue(name)
      return <MapShape key={`${id}/${name}`} kind={kind} vertices={vertices} index={index}
        color={`hsl(${h}, 60%, 55%)`} edge={`hsl(${h}, 75%, 70%)`} />
    })
  })
}

export function NationOverlay() {
  const { data: nations } = useResource(listNations)
  return nations?.map((n, index) => n.vertices?.length >= 3 && (
    <MapShape key={n.nation_id} kind="nation" vertices={n.vertices} index={index} color={n.color} edge={n.color} />
  ))
}
