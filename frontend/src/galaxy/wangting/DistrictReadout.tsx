import type { RefObject } from 'react'
import './districtReadout.css'

export type ReadoutRef = RefObject<HTMLDivElement | null>

export default function DistrictReadout({ ref }: { ref: ReadoutRef }) {
  return <div ref={ref} className="district-readout" aria-hidden="true" />
}
