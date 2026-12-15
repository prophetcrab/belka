import { DISK_WIDTH, KIND } from './starField'
import { HALF_HEIGHT } from './gasVolume'

// 所有坐标随盘面运动。合成在线性空间进行，最后由画布统一压缩高光。
const shared = /* glsl */ `
  uniform vec4 uView;
  #define uLight uView.x
  #define uNear uView.y
  #define uPixels uView.z
  #define uTime uView.w
`

const gas = shared + /* glsl */ `
  uniform highp sampler3D uGas;
  const float WIDTH = ${DISK_WIDTH.toFixed(1)};
  const float H = ${HALF_HEIGHT};
  vec3 transmittance(float depth) {
    return exp(-depth * vec3(1.55, 2.45, 3.25));
  }

  // 沿流线反向取样。逐轴剪切只依赖另外两轴，组合后体积保持不变。
  // 随半径变化的角位移和局部涡流是可循环的，长时间播放也不会把云团拉成细丝。
  float extinction(vec3 p) {
    if (abs(p.y) > 0.32) return 0.0;
    float r = length(p.xz);
    if (r > 8.8 || r < 0.30) return 0.0;
    float angle = 0.12 * sin(uTime + r * 0.68) / (0.85 + r * 0.32);
    float c = cos(angle), s = sin(angle);
    vec3 q = p * vec3(0.24, 0.87, 0.24);
    q.xz = mat2(c, s, -s, c) * q.xz;
    q.x += 0.055 * sin(q.z * 11.0 + q.y * 3.0 + uTime * 2.0);
    q.z += 0.046 * sin(q.x * 13.0 - q.y * 5.0 - uTime * 3.0);
    q.y += 0.038 * sin(q.x * 17.0 + q.z * 8.0 + uTime);
    float cloud = textureLod(uGas, q, 0.0).r;
    float eddy = textureLod(uGas, 2.83 * q.zxy + vec3(0.17,0.61,0.32), 0.0).r;
    float density = smoothstep(0.32, 0.85, 0.72 * cloud + 0.28 * eddy);
    float height = p.y + (eddy - 0.5) * 0.09;
    float envelope = smoothstep(0.30, 1.4, r) * (1.0 - smoothstep(5.5, 8.8, r));
    return 7.1 * density * density * envelope * exp(-height * height * 62.0);
  }
`

export const diskVertex = /* glsl */ `
  varying vec3 vPoint;
  varying vec3 vEye;
  void main() {
    vPoint = position;
    // 盘面只有刚体变换，旋转矩阵的转置等于逆。
    vEye = -modelViewMatrix[3].xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const diskFragment = gas + /* glsl */ `
  uniform sampler2D uDiffuse;
  varying vec3 vPoint;
  varying vec3 vEye;
  void main() {
    // 从包围盒背面沿视线求入口，相机在盒内时从相机开始。
    vec3 ray = normalize(vEye - vPoint);
    vec3 bounds = vec3(WIDTH * 0.5, H, WIDTH * 0.5);
    vec3 lengths = (bounds - sign(ray) * vPoint) / max(abs(ray), vec3(0.00001));
    float path = min(length(vEye - vPoint), min(lengths.x, min(lengths.y, lengths.z)));
    vec3 start = vPoint + ray * path;
    // 通过线段上离盘轴最近的位置剔除四角，避免在空体积上执行积分。
    float closest = clamp(dot(start.xz, ray.xz) / max(dot(ray.xz, ray.xz), 1e-6), 0.0, path);
    if (length(start.xz - ray.xz * closest) >= WIDTH * 0.5) discard;
    // 侧视光程更长，增加采样，远景用较低层级的星光纹理避免抖动。
    int steps = int(clamp(5.0 + path * 2.0, 7.0, 32.0));
    float ds = path / float(steps);
    float lod = max(0.0, log2(max(1.0, length(vEye - start) * 0.08 / uPixels)));
    float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5;
    vec3 p = start - ray * ds * (0.5 + jitter * smoothstep(1.5, 6.0, path) * 0.72);
    vec3 emission = vec3(0.0);
    vec3 transmission = vec3(1.0);
    for (int i = 0; i < steps; i++) {
      vec3 light = textureLod(uDiffuse, p.xz / WIDTH + 0.5, lod).rgb;
      float tau = extinction(p) * ds;
      // 前向积分。每段恒星辐射穿过半段介质，从更远处来的光要穿过整段。
      vec3 halfT = transmittance(tau * 0.5);
      float stars = exp(-p.y * p.y * 25.0) * ds * 2.82;
      vec3 scattered = vec3(0.24,0.43,0.78) * (1.0 - halfT) * 0.36;
      emission += transmission * light * light * (stars * halfT + scattered);
      transmission *= halfT * halfT;
      if (transmission.r < 0.012) break;
      p -= ray * ds;
    }
    float inclination = 0.36 + 0.64 * abs(ray.y);
    gl_FragColor = vec4(emission * inclination * uLight * (1.0 - 0.54*uNear), 1.0);
  }
`

export const stellarGas = gas + /* glsl */ `
  // 遮除当前航区包围球内的背景星和特殊天体，给真实世界坐标留空。
  uniform vec4 uExclude;
  float backgroundWeight(vec3 p) {
    if (uExclude.w <= 0.0) return 1.0;
    return smoothstep(0.0, 0.12, distance(p, uExclude.xyz) - uExclude.w);
  }

  // 星点只需累积它到相机之间的消光。裁掉气体层外的空段，翻到背面也能正确遮挡。
  float opticalDepth(vec3 p, vec3 ray, float distanceToEye) {
    float side = ray.y < 0.0 ? -1.0 : 1.0;
    float slope = max(abs(ray.y), 0.0001);
    float y = p.y * side;
    float enter = max(0.0, (-0.28-y) / slope);
    float leave = min(distanceToEye, (0.28-y) / slope);
    if (leave <= enter) return 0.0;
    float ds = min(leave-enter, 3.2) / 3.0;
    p += ray * (enter + ds * 0.5);
    return ds * (extinction(p) + extinction(p + ray * ds) + extinction(p + ray * ds * 2.0));
  }
`

export const starVertex = stellarGas + /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aKind;
  varying vec3 vLight;
  flat varying int vKind;
  varying vec2 vAxis;
  flat varying float vSlice;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float distanceZ = max(-mv.z, 0.1);
    vec3 ray = normalize(-mv.xyz * mat3(modelViewMatrix));
    float depth = opticalDepth(position, ray, length(mv.xyz));
    vec3 light = aColor * transmittance(depth) * uLight;
    float scale = pow(17.0/distanceZ, 0.73);
    float diameter = min(aSize * 1.67 * scale, 8.0) * uPixels;
    vAxis = vec2(1.0,0.0);
    vSlice = 0.0;
    if (aKind == ${KIND.star}.0) {
      // 保持亚像素恒星的积分亮度，慢速旋转时不会忽明忽暗。
      gl_PointSize = max(2.25, diameter);
      float coverage = diameter / gl_PointSize;
      light *= coverage * coverage * mix(0.83, 0.72, uNear);
    } else if (aKind == ${KIND.beacon}.0) {
      gl_PointSize = clamp(diameter * 2.85, 7.0, 36.0);
    } else {
      gl_PointSize = clamp(aSize * 2.6 * scale * uPixels, 3.0, 96.0);
      float angle = dot(position, vec3(3.7, 5.8, 2.7));
      vSlice = fract(angle);
      // 随相机投影局部壳层的长轴，倾角同时影响投影轴比。
      vec3 normal = vec3(cos(angle), sin(angle*2.5), sin(angle));
      vAxis = (mat3(modelViewMatrix) * normalize(normal)).xy;
    }
    vKind = int(aKind);
    vLight = light * smoothstep(0.2, 1.6, distanceZ) * backgroundWeight(position);
  }
`

export const starFragment = /* glsl */ `
  uniform highp sampler3D uGas;
  varying vec3 vLight;
  flat varying int vKind;
  varying vec2 vAxis;
  flat varying float vSlice;
  float nebula(vec2 p) {
    float tilt = length(vAxis);
    vec2 axis = tilt > 0.0001 ? vAxis / tilt : vec2(1.0, 0.0);
    vec2 q = mat2(axis, -axis.y, axis.x) * p;
    float r = length(q);
    float weight = 0.0;
    float turbulence = sin(13.0*q.y + 2.0*sin(q.x*9.0)) * sin(21.0*q.x - q.y*6.0);
    if (vKind == ${KIND.hii}) {
      // 热星附近气体较稀，电离前沿随局部密度起伏。每个星协固定使用不同的体素切片。
      float gas = textureLod(uGas, vec3(q*0.72, vSlice), 0.0).r;
      float front = (length(q*vec2(1.0,1.28)) + 0.38*(gas-0.5) - 0.28)*5.2;
      weight = (0.14 + 0.7*gas) * (0.64*exp(-front*front) + 0.39*exp(-6.0*r*r));
    } else if (vKind == ${KIND.reflection}) {
      q.y = (q.y + 0.16*sin(q.x*5.0)) * 1.8;
      weight = (0.92 + 0.4*turbulence) * exp(-3.8*dot(q,q));
    } else if (vKind == ${KIND.planetary}) {
      float shell = (length(q*vec2(1.0,1.0+0.64*tilt*tilt))-0.58)*5.2;
      weight = 0.62*exp(-shell*shell) + 0.28*exp(-4.0*r*r);
    } else {
      // 超新星遗迹的激波前缘呈断续的丝状亮边。
      float shock = (r - 0.65 - 0.085*turbulence - 0.065*sin(12.0*q.x))*12.0;
      weight = exp(-shock*shock) * (0.12 + 0.88*smoothstep(-0.45,0.72,sin(9.0*q.x+11.0*q.y)));
    }
    return weight;
  }
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d2 = dot(p,p);
    if (d2 > 1.0) discard;
    float weight = exp(-4.4*d2);
    if (vKind == ${KIND.beacon}) {
      float rays = exp(-min(abs(p.x),abs(p.y))*52.0);
      weight = 1.5*exp(-84.0*d2) + 0.17*exp(-7.5*d2) + 0.38*rays*(1.0-sqrt(d2));
    } else if (vKind >= ${KIND.hii}) {
      weight = nebula(p);
    }
    gl_FragColor = vec4(vLight * weight, 1.0);
  }
`

// 朝向相机的核球剖面。不同半径的亮度独立衰减，让核心在侧视时仍然有厚度。
export const coreVertex = /* glsl */ `
  varying vec2 vOffset;
  varying float vCore;
  void main() {
    vOffset = position.xy;
    vec4 mv = modelViewMatrix[3];
    // 进入核球时逐渐交给体积星光，避免贴近相机的光晕平面铺满视野。
    vCore = smoothstep(0.4, 1.6, -mv.z);
    mv.xy += vOffset;
    gl_Position = projectionMatrix * mv;
  }
`

export const coreFragment = shared + /* glsl */ `
  varying vec2 vOffset;
  varying float vCore;
  void main() {
    float r = length(vOffset);
    vec3 core = vec3(1.0,0.94,0.82) * 3.2 * exp(-r*22.0);
    core += vec3(1.0,0.77,0.49) * 1.04 * exp(-r*4.7);
    core += vec3(1.0,0.52,0.21) * 0.19 * exp(-r*2.2);
    gl_FragColor = vec4(core * vCore * uLight * (1.0-0.6*uNear) * (1.0-smoothstep(1.65,2.0,r)),1.0);
  }
`
