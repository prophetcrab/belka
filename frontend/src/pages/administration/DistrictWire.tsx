import type { DistrictLens } from './districtCamera'

export default function DistrictWire({ paths, lens }: { paths: string[]; lens: DistrictLens }) {
  return (
    <g transform={'translate(' + lens.x + ' ' + lens.y + ')'} fill="none" strokeLinecap="round" strokeDasharray="7 5">
      {paths.map((path, i) => path && (
        <g key={i} opacity={.56 + .14 * i}>
          <path d={path} stroke="#20ccff" strokeWidth="5" opacity=".2" />
          <path d={path} stroke="#a4f7ff" strokeWidth={1.35 + i * .19} />
        </g>
      ))}
    </g>
  )
}
