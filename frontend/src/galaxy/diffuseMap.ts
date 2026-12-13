import * as THREE from 'three'
import { ARMS, DISK_WIDTH, OUTER_RADII, OUTER_SHEAR } from './starField'

/** 仅预计算径向星光和局部亮度起伏。RGB 存星光的平方根，体积积分时恢复线性亮度。 */
const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform vec4 uArm[${ARMS.length}];
  const int SECTORS = ${OUTER_RADII.length};
  uniform float uRadii[SECTORS];

  float hash(vec2 p) {
    vec3 p3 = fract(p.xyx * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
               mix(hash(i+vec2(0,1)), hash(i+1.0), f.x), f.y);
  }
  float fbm(vec2 p) {
    float value = 0.0, amp = 0.48;
    for(int i=0; i<6; i++){
      value += amp * (noise2(p) - 0.5);
      p = mat2(1.63,1.24,-1.24,1.63) * p + 19.1;
      amp *= 0.57;
    }
    return value;
  }
  float bell(float x) { return exp(-x*x); }

  void main() {
    vec2 p = (vUv - 0.5) * ${DISK_WIDTH.toFixed(1)};
    float r = max(length(p), 0.001);
    if (r > 8.95) { gl_FragColor = vec4(0); return; }
    float theta = atan(p.y, p.x);
    float warp = fbm(p * 1.35 + 27.0);
    float bands = fbm(p * 4.0 + warp * 1.4);
    float cloud = fbm(p * 9.5 + 2.0 * bands);
    float clumps = max(0.1, 1.0 + 2.1*warp + 1.8*bands + 1.15*cloud);
    // 与薄盘星点共用大尺度边界，细尺度上由局部云团切出深浅不同的空隙。
    float sector = fract((theta - ${OUTER_SHEAR}*(r-6.0)) / 6.2831853) * float(SECTORS);
    int k = int(sector) % SECTORS;
    float reach = mix(uRadii[k], uRadii[(k+1) % SECTORS], fract(sector));
    float outer = smoothstep(4.6, 7.0, r);
    float structure = smoothstep(-0.18, 0.27, warp + 0.88*bands + 0.44*cloud);
    float taper = 1.0 - smoothstep(reach-1.25, reach+0.21, r - 0.86*warp - 0.48*bands);
    taper *= mix(1.0, 0.10 + 0.76*structure, outer);
    float arms = 0.0;
    for(int i=0; i<${ARMS.length}; i++) {
      vec4 a = uArm[i];
      float phase = a.x + a.y*log(r) + 0.10*sin(1.65*r + a.x);
      float delta = theta - phase;
      float d = atan(sin(delta), cos(delta)) * r / (0.22 + 0.12*r);
      d += 0.88*warp + 0.36*bands;
      // 外臂从平滑的亮脊逐步分裂成细丝，星点继续延伸到弥散光之外。
      float tip = smoothstep(a.z-2.65, a.z-0.65, r);
      d += tip * (1.35*warp + 0.9*bands);
      float weight = a.w * (1.0 - smoothstep(a.z-1.34, a.z+0.18, r - tip*(warp+bands)));
      weight *= mix(1.0, 0.10 + 1.10*structure, tip);
      // 宽阔的臂肩包住较窄的亮脊，避免短臂和主臂在内圈连成一片。
      float ridge = 0.35*bell(d*0.56) + 0.65*bell(d);
      float strands = 0.82*bell(d*1.47) + 0.38*bell((d-1.18-1.4*bands)*2.6);
      arms += weight * mix(ridge, strands, tip);
    }
    float inner = smoothstep(0.48, 1.55, r);
    float spiral = arms * inner * exp(-r*0.225) * (0.40 + 0.60*clumps);

    // 年老星盘从内圈暖金渐变到灰蓝，年轻旋臂由冷白和淡青色星云组成。
    vec3 hue = mix(vec3(1.0,0.68,0.43), vec3(0.40,0.54,0.94), smoothstep(0.4,4.5,r));
    vec3 disk = hue * 0.21 * exp(-r*0.385) * taper * (0.5 + 0.5*clumps);
    vec3 blue = mix(vec3(0.64,0.79,1.0), vec3(0.25,0.47,1.0), smoothstep(1.8,6.5,r));
    vec3 light = (disk + blue * 0.32 * spiral) * (1.0 - smoothstep(8.55, 8.94, r));
    float bar = length(vec2(p.x + p.y*0.25, 1.8*(p.y-p.x*0.25)));
    light += vec3(1.0,0.61,0.32) * 0.56 * exp(-bar*1.55);
    gl_FragColor = vec4(sqrt(max(light,vec3(0))), 1.0);
  }
`

export function createDiffuseMap() {
  const target = new THREE.WebGLRenderTarget(1536, 1536, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  })
  target.texture.name = '银河 · 弥散星光'
  return target
}

export function bakeDiffuseMap(gl: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget) {
  const previous = gl.getRenderTarget()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: {
      uArm: { value: ARMS.map(a => new THREE.Vector4(a.angle, a.twist, a.end, a.strength)) },
      uRadii: { value: OUTER_RADII },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader,
    depthTest: false, depthWrite: false,
  }))
  quad.frustumCulled = false
  try {
    gl.setRenderTarget(target)
    gl.render(quad, new THREE.Camera())
  } finally {
    gl.setRenderTarget(previous)
    quad.geometry.dispose()
    quad.material.dispose()
  }
}
