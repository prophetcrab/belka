import { useState, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { OrbitControls } from '@react-three/drei'
import { motion } from 'framer-motion'
import { PRESET_LIST, DEFAULT_STYLE } from './presets'
import GalaxyCore from './GalaxyCore'
import SpiralArms from './SpiralArms'
import GalaxyStars from './GalaxyStars'
import GalaxyNebula from './GalaxyNebula'
import type { GalaxyStyleId } from '../types'

/** 3D 场景内容 */
function GalaxyScene({ styleId }: { styleId: GalaxyStyleId }) {
  const preset = PRESET_LIST.find((p) => p.id === styleId) ?? PRESET_LIST[0]

  return (
    <>
      {/* 背景色 */}
      <color attach="background" args={[preset.bgColor]} />

      {/* 灯光 */}
      <ambientLight intensity={0.05} />

      {/* 星系组件 */}
      <GalaxyCore preset={preset} />
      <SpiralArms preset={preset} />
      <GalaxyNebula preset={preset} />
      <GalaxyStars />

      {/* 后处理：Bloom 辉光 */}
      <EffectComposer>
        <Bloom
          intensity={preset.bloomIntensity}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          mipmapBlur
          radius={preset.bloomRadius}
        />
      </EffectComposer>

      {/* 视角控制（限制为旋转+缩放，不平移） */}
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={6}
        maxDistance={20}
        autoRotate
        autoRotateSpeed={0.3}
        maxPolarAngle={Math.PI / 1.8}
        minPolarAngle={Math.PI / 3}
      />
    </>
  )
}

/** 风格切换按钮条 */
function StyleSwitcher({
  current,
  onChange,
}: {
  current: GalaxyStyleId
  onChange: (id: GalaxyStyleId) => void
}) {
  return (
    <div
      className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2"
      style={{ pointerEvents: 'auto' }}
    >
      {PRESET_LIST.map((p) => {
        const isActive = current === p.id
        return (
          <motion.button
            key={p.id}
            onClick={() => onChange(p.id)}
            className={`px-5 py-2 rounded-full text-xs tracking-widest border transition-all duration-500 cursor-pointer ${
              isActive
                ? 'bg-white/10 border-white/30 text-white backdrop-blur-md'
                : 'bg-transparent border-white/10 text-white/40 hover:text-white/70 hover:border-white/20'
            }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {p.label}
          </motion.button>
        )
      })}
    </div>
  )
}

/** 银河主画布 —— 包含 Canvas + 覆盖层 */
export default function GalaxyCanvas() {
  const [styleId, setStyleId] = useState<GalaxyStyleId>(DEFAULT_STYLE)

  return (
    <div className="absolute inset-0">
      <Suspense fallback={null}>
        <Canvas
          camera={{ position: [0, 5, 8], fov: 45 }}
          gl={{ antialias: true, alpha: false }}
        >
          <GalaxyScene styleId={styleId} />
        </Canvas>
      </Suspense>

      {/* 风格切换 */}
      <StyleSwitcher current={styleId} onChange={setStyleId} />
    </div>
  )
}
