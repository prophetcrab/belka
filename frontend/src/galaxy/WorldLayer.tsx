import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STAR_OFFSETS } from './utils'
import { listWorlds } from '../api/map'
import { useResource } from '../hooks/useResource'

/** 星核和定位环合批绘制，角直径固定，缩远后仍能辨认世界。 */
export default function WorldLayer({ districtFilter, routeFilter }: { districtFilter?: string[]; routeFilter?: string[] }) {
  const { data: worlds } = useResource(listWorlds)
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 } }), [])
  const { positions, colors } = useMemo(() => {
    const xyz: number[] = [], rgb: number[] = []
    const filters = [districtFilter, routeFilter].filter((f): f is string[] => f !== undefined)
    for (const world of worlds ?? []) {
      if (!world.position || (filters.length && !filters.some(f => !f.length || f.includes(world.region_id)))) continue
      const [x, y, z] = world.position.length === 3 ? world.position : [world.position[0], .42, world.position[1]]
      const stars = world.stars?.length ? world.stars.slice(0, 4) : [{ color: '#ffcc44' }]
      const offsets = STAR_OFFSETS[stars.length - 1]
      stars.forEach((star, i) => {
        xyz.push(x + offsets[i][0], y, z + offsets[i][1])
        rgb.push(...new THREE.Color(star.color || '#ffcc44').toArray())
      })
    }
    return { positions: new Float32Array(xyz), colors: new Float32Array(rgb) }
  }, [worlds, districtFilter, routeFilter])

  useFrame(({ clock, gl }) => {
    if (!material.current) return
    material.current.uniforms.uTime.value = clock.elapsedTime
    material.current.uniforms.uDpr.value = gl.getPixelRatio()
  })
  if (!positions.length) return null
  return (
    <group renderOrder={5}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <shaderMaterial ref={material} transparent depthWrite={false} vertexColors uniforms={uniforms}
          vertexShader={`
            uniform float uDpr;
            varying vec3 vColor;
            void main(){
              vColor = color;
              gl_PointSize = 21.0 * uDpr;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vColor;
            uniform float uTime;
            void main(){
              float d = length(gl_PointCoord*2.0-1.0);
              float ring = 1.0 - smoothstep(0.0,0.105,abs(d - 0.75 - 0.06*sin(2.0*uTime)));
              float core = exp(-13.0*d*d);
              gl_FragColor = vec4(vColor * (ring + 2.5*core), max(ring, 1.0 - smoothstep(0.3,0.7,d)));
            }
          `}
        />
      </points>
    </group>
  )
}
