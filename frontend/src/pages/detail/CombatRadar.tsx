import { useId, useState } from 'react'
import { combatAxes, type CombatRatings } from '../../data/characters/types'
import './combatRadar.css'

const maxScore = 10
const radius = 104
const axes = combatAxes.map(([key, label], i) => {
  const angle = i * 2 * Math.PI / combatAxes.length
  return { key, label, x: Math.sin(angle), y: -Math.cos(angle) }
})

function polygon(values: number[]) {
  return axes.map(({ x, y }, i) => {
    const r = radius * values[i] / maxScore
    return `${x * r},${y * r}`
  }).join(' ')
}

const rings = Array.from({ length: maxScore }, (_, i) => polygon(axes.map(() => i + 1)))

export default function CombatRadar({ ratings }: { ratings: CombatRatings }) {
  const fillId = useId()
  const [pinned, setPinned] = useState<number | null>(null)
  const scores = axes.map(({ key }) => ratings[key])
  if (!scores.every(score => Number.isFinite(score) && score >= 0 && score <= maxScore)) return null

  function toggle(index: number) {
    setPinned(current => current === index ? null : index)
  }

  return (
    <div className="combat-radar">
      <h3 className="combat-radar-heading">高阶魔法对抗</h3>
      <svg viewBox="-164 -164 328 328" role="group" aria-label="高阶魔法对抗六维图"
        data-pinned={pinned !== null || undefined}
        onClick={() => setPinned(null)}
        onKeyDown={event => {
          if (event.key !== 'Escape' || pinned === null) return
          event.stopPropagation()
          event.preventDefault()
          setPinned(null)
        }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0.3" y2="1">
            <stop stopColor="#59f4ff" stopOpacity=".55" />
            <stop offset="1" stopColor="#2099f8" stopOpacity=".18" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="#73dfff" aria-hidden="true">
          {rings.map((points, i) => (
            <polygon key={i} className="radar-grid-ring" points={points} strokeOpacity={i % 2 ? .24 : .09}
              style={{ animationDelay: `${i * 28}ms` }} />
          ))}
          {axes.map(({ key, x, y }) => (
            <line key={key} x2={x * radius} y2={y * radius} strokeOpacity=".38" />
          ))}
        </g>
        <g className="combat-radar-profile" aria-hidden="true">
          <polygon points={polygon(scores)} stroke="#66ecff" strokeWidth="2"
            fill={`url(#${fillId})`} strokeLinejoin="round" />
          {axes.map(({ key, x, y }, i) => {
            const r = radius * scores[i] / maxScore
            return <circle key={key} cx={x * r} cy={y * r} r="4" fill="#edffff" stroke="#19ccf7" strokeWidth="2" />
          })}
        </g>
        <circle r="20" fill="transparent" aria-hidden="true" />
        {axes.map(({ key, label, x, y }, i) => {
          const score = scores[i]
          const r = radius * score / maxScore
          const topAtLimit = i === 0 && score === maxScore
          return (
            <g key={key} className="radar-axis" role="button" tabIndex={0}
              aria-label={`${label} ${score} 分`} aria-pressed={pinned === i}
              onClick={event => {
                event.stopPropagation()
                event.currentTarget.focus({ preventScroll: true })
                toggle(i)
              }}
              onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                if (!event.repeat) toggle(i)
              }}>
              {/* 扇区覆盖整条轴，中心留空用于取消选中。 */}
              <path transform={`rotate(${i * 60})`} fill="transparent"
                d="M-10 -17 L-76 -132 A152 152 0 0 1 76 -132 L10 -17 Z" />
              {/* 低分顶点接近图心，让整个圆点都能被选中。 */}
              {score > 0 && score <= 2 && <circle cx={x * r} cy={y * r} r="8" fill="transparent" />}
              <g className="radar-highlight" fill="none" stroke="currentColor" pointerEvents="none">
                <polygon points={polygon(axes.map(() => score))} strokeOpacity=".62" strokeWidth="1.4" />
                <line className="radar-beam" x2={x * r} y2={y * r} pathLength="1" strokeWidth="2.5" />
                <line x1={x * r} y1={y * r} x2={x * radius} y2={y * radius} strokeDasharray="3 4" />
                <g transform={`translate(${x * r} ${y * r})`}>
                  <circle className="radar-reticle" r="11" strokeWidth="2" strokeDasharray="12 5.28" />
                  <circle r="5" fill="#fff" strokeWidth="2.5" />
                </g>
              </g>
              <g transform={`translate(${x * 150} ${y * 137})`}>
                <rect x="-33" y="-26" width="66" height="52" rx="6" fill="transparent" />
                <text y={topAtLimit ? -6 : -3} textAnchor="middle" fontSize="17" fill="#c6e9f6">
                  {label}
                  <tspan x="0" dy={topAtLimit ? 21 : 24} fontSize="23" fontWeight="650" fill="currentColor">{score}</tspan>
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
