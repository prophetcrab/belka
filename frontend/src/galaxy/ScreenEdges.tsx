import { useCallback, useRef, type ReactNode, type RefObject } from 'react'
import ImperialClock from '../components/ImperialClock'
import './screenEdges.css'

// 每 30° 重复一组刻度，只在相机转向时平移图案。
const PERIOD = 72

export function useHeadingScale() {
  const ticks = useRef<SVGPatternElement>(null)
  const onHeading = useCallback((radians: number) => {
    if (!ticks.current) return
    const x = (800 + ((radians * 6 / Math.PI) % 1) * PERIOD).toFixed(2)
    if (ticks.current.getAttribute('x') !== x) ticks.current.setAttribute('x', x)
  }, [])
  return { ticks, onHeading }
}

const upper = 'M20 15 H153 Q191 15 225 25 L266 36 Q278 39 299 39 H344 Q359 39 377 43 L494 69 Q513 73 535 73 H594 Q600 73 603 78 L612 92'
const lower = 'M22 989 C313 931 514 930 800 930 S1287 931 1578 989'

export default function ScreenEdges({ compact, ticks, children }: {
  compact: boolean
  ticks: RefObject<SVGPatternElement | null>
  children: ReactNode
}) {
  return (
    <div className="screen-edges" data-compact={compact || undefined}>
      <div className="edge-top">
        <svg aria-hidden="true" viewBox="0 0 612 100" preserveAspectRatio="none">
          <use href="#edge-wing" />
        </svg>
        <div className="edge-clock">
          <svg aria-hidden="true" viewBox="0 0 256 100" preserveAspectRatio="none">
            <path d="M0 68H256L240 79Q237 82 231 82H25Q19 82 16 79Z" fill="url(#edge-arc)" opacity=".15" />
            <path d="M0 68L16 79Q19 82 25 82H231Q237 82 240 79L256 68" stroke="url(#edge-arc)" />
            <path d="M108 82H148" className="edge-highlight" />
          </svg>
          {!compact && <ImperialClock />}
        </div>
        <svg aria-hidden="true" viewBox="0 0 612 100" preserveAspectRatio="none">
          <use href="#edge-wing" transform="translate(612 0) scale(-1 1)" />
        </svg>
      </div>

      <svg className="edge-bottom" aria-hidden="true" viewBox="0 900 1600 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="edge-rim">
            <stop stopColor="#299ed3" stopOpacity="0" />
            <stop offset=".37" stopColor="#4bd8ff" stopOpacity=".7" />
            <stop offset=".73" stopColor="#41c5f1" stopOpacity=".85" />
            <stop offset="1" stopColor="#a0f3ff" />
          </linearGradient>
          <linearGradient id="edge-arc">
            <stop stopColor="#35baff" stopOpacity="0" />
            <stop offset=".23" stopColor="#66d6ff" stopOpacity=".75" />
            <stop offset=".5" stopColor="#92efff" />
            <stop offset=".77" stopColor="#66d6ff" stopOpacity=".75" />
            <stop offset="1" stopColor="#35baff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="edge-wash" x2="0" y2="1">
            <stop stopColor="#2695c3" stopOpacity=".32" />
            <stop offset="1" stopColor="#03243b" stopOpacity="0" />
          </linearGradient>
          <g id="edge-wing">
            <path d={upper + ' L582 59 H539 Q515 59 497 55 L380 32 Q365 29 344 29 H299 Q280 29 268 26 L225 17 Q191 9 153 9 H20Z'}
              fill="url(#edge-rim)" opacity=".17" />
            <path d={upper} stroke="url(#edge-rim)" />
            <path d="M309 29 H344 Q365 29 380 32 L497 55 Q515 59 539 59 H581"
              stroke="#67dbff" opacity=".35" />
            <path d="M279 38 Q286 39 299 39 H335 M555 73 H594 Q600 73 603 78 L612 92"
              className="edge-highlight" />
          </g>
          <pattern id="azimuth-ticks" ref={ticks} patternUnits="userSpaceOnUse" x="800" y="948" width={PERIOD} height="18">
            <path d="M1 0V14 M37 0V9" stroke="#94eaff" />
            <path d="M13 0V5 M25 0V5 M49 0V5 M61 0V5" stroke="#5abddf" />
          </pattern>
          <mask id="edge-scale-fade">
            <rect x="665" y="948" width="270" height="17" fill="url(#edge-arc)" />
          </mask>
        </defs>
        <path d={lower + ' V1002 H22Z'} fill="url(#edge-wash)" />
        <path d={lower} stroke="url(#edge-arc)" />
        <path d={lower} stroke="url(#edge-arc)" opacity=".36" transform="translate(0 9)" />
        {children && (
          <path d={lower} pathLength="100" className="edge-highlight edge-layer-mark" />
        )}
        <g className="edge-scale">
          <rect x="665" y="948" width="270" height="17" fill="url(#azimuth-ticks)" mask="url(#edge-scale-fade)" />
          <path d="M794 975 801 969 808 975" className="edge-highlight" />
        </g>
      </svg>
      {children}
    </div>
  )
}
