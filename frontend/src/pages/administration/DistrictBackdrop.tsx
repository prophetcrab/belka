import { useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { PerspectiveCamera } from 'three'
import GalaxyDisk from '../../galaxy/GalaxyDisk'
import SkySphere from '../../galaxy/SkySphere'
import { updateSkyCamera, type DistrictLens } from './districtCamera'

export default function DistrictBackdrop({ lens }: { lens: DistrictLens }) {
  const { model } = lens
  const camera = useMemo(() => new PerspectiveCamera(60, 1, .001, 1000), [])
  const redraw = useRef<() => void>(null)
  useLayoutEffect(() => {
    updateSkyCamera(camera, lens)
    redraw.current?.()
  }, [camera, lens])

  // 只在镜头变化时重绘。拖动过程中沿用同一份场景和 GPU 缓冲。
  return useMemo(() => (
    <div className="atlas-sky" aria-hidden="true">
      <Canvas frameloop="demand" camera={camera} dpr={1} resize={{ offsetSize: true }}
        gl={{ antialias: false, alpha: false }}
        onCreated={({ invalidate }) => { redraw.current = invalidate }}>
        <SkySphere local />
        <GalaxyDisk animate={false} light={.62} localView={model} />
        <EffectComposer multisampling={0}>
          <ToneMapping />
        </EffectComposer>
      </Canvas>
    </div>
  ), [camera, model])
}
