import { Suspense, memo } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { OrbitControls } from '@react-three/drei'
import SkySphere, { StarField, BrightStars } from './SkySphere'
import GalaxyCore from './GalaxyCore'
import SpiralArms from './SpiralArms'

/** 银河主画布（memo 防止父组件重渲染时 Canvas 重置） */
const GalaxyCanvas = memo(function GalaxyCanvas() {
  return (
    <div className="absolute inset-0">
      <Suspense
        fallback={
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <div className="w-8 h-8 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" />
          </div>
        }
      >
        <Canvas
          camera={{ position: [0, 8, 13], fov: 45 }}
          gl={{ antialias: true, alpha: false }}
        >
          {/* 背景天空球 */}
          <SkySphere />
          <StarField />
          <BrightStars />

          {/* 银河核心 */}
          <GalaxyCore />

          {/* 旋臂 + 臂间星盘 */}
          <SpiralArms />

          {/* 后处理辉光 */}
          <EffectComposer>
            <Bloom
              intensity={1.2}
              luminanceThreshold={0.1}
              luminanceSmoothing={0.9}
              mipmapBlur
              radius={0.5}
            />
          </EffectComposer>

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={3}
            maxDistance={40}
            autoRotate
            autoRotateSpeed={0.08}
            maxPolarAngle={Math.PI}
            minPolarAngle={0}
          />
        </Canvas>
      </Suspense>
    </div>
  )
})

export default GalaxyCanvas
