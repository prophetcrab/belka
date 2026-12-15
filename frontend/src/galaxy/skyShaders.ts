import { tide } from './skyField.ts'

const dimCenter = /* glsl */ `
  float visibility(vec3 mv) {
    #ifdef INSIDE_DISK
    // 从航区向外看时，银心不再固定在画面中央，沿盘面方向减弱透过星带的远光。
    vec3 direction = normalize(mv) * mat3(viewMatrix);
    return mix(0.16, 0.82, smoothstep(0.0, 0.18, abs(direction.y)));
    #else
    // 靠近盘面时，避免透明星盘背后的伴星系穿过尘埃，显得浮在旋臂上。
    float distanceFade = smoothstep(3.0, 17.0, length(cameraPosition));
    return mix(0.05,1.0,smoothstep(0.12,0.37,length(normalize(mv).xy))) * distanceFade;
    #endif
  }
`

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  varying vec3 vView;
  varying vec3 vEye;
  void main() {
    vDir = position;
    // 天球只随朝向变化。保留镜头在天球局部坐标中的位置，供有限距离的潮汐尾使用。
    vEye = transpose(mat3(modelMatrix)) * cameraPosition;
    vView = mat3(modelViewMatrix) * position;
    gl_Position = projectionMatrix * vec4(vView, 1.0);
  }
`

export const skyFragment = dimCenter + /* glsl */ `
  uniform highp sampler3D uCloud;
  uniform vec3 uSource;
  uniform vec3 uAssociation;
  const int NURSERIES = ${tide.nurseries.length};
  uniform vec4 uNurseries[NURSERIES];
  varying vec3 vDir;
  varying vec3 vView;
  varying vec3 vEye;

  float field(vec3 p) { return textureLod(uCloud, p, 0.0).r - 0.5; }
  float falloff(float x) { return exp(-x*x); }

  // 将视线投到天体所在平面。与星表共用原点和视线深度，镜头移动时维持相对位置。
  vec2 projectRay(vec3 ray, vec3 center) {
    return (vEye.xy + ray.xy * ((center.z - vEye.z) / ray.z) - center.xy) / -center.z;
  }

  vec3 tidalTail(vec2 p) {
    float x = p.x;
    float y = p.y - x * (${tide.slope.toFixed(4)} - ${tide.bend.toFixed(4)} * x);
    float t = abs(x);
    if (t > 0.38 || abs(y) > 0.19) return vec3(0.0);

    // 剥离的老恒星逐渐散开。另一端的气体偏离星流，较窄的丝状结构断续发光。
    float fade = 1.0 - smoothstep(0.04, 0.37, t);
    vec3 uv = vec3(x, y, 0.13);
    float swell = field(uv * vec3(4.0, 7.0, 1.0));
    float eddy = field(uv * vec3(10.0, 21.0, 2.0) + 0.15*swell);
    float fine = field(uv * vec3(43.0, 73.0, 3.0) + 0.22*eddy);
    float warp = 0.018*swell + 0.009*eddy + 0.004*fine;
    float width = 0.014 + t*0.174;
    float old = falloff((y + 0.4*warp) / width) * (0.6 + 0.34*swell + 0.22*eddy + 0.32*fine);
    float gas = (y + 0.109*x*smoothstep(0.0,0.25,x) + warp) / (0.007 + 0.049*t);
    float density = clamp(0.38 + 0.65*swell + 0.86*eddy + 0.72*fine, 0.0, 1.0);
    float cloud = falloff(gas) * density * (0.05 + 0.95*smoothstep(-0.07,0.11,x));
    float dust = falloff(2.6*(gas + 0.49)) * density * smoothstep(-0.1,0.03,x);
    vec3 light = vec3(0.016,0.016,0.017) * old + vec3(0.048,0.059,0.082) * cloud;
    light *= fade * (1.0 - 0.77*dust);

    // 星团周围的热气体被吹开，保留朝向致密气体一侧的断裂亮边。
    if (x < 0.0) return light;
    for (int i = 0; i < NURSERIES; i++) {
      vec4 k = uNurseries[i];
      vec2 local = (p-k.xy) / k.z;
      float r = length(local) + 0.38*eddy + 0.56*fine;
      float lip = falloff((r - 1.06) * 3.0) * smoothstep(-0.9, 0.53, -local.y + eddy);
      light += k.w * (vec3(0.057,0.081,0.137) * falloff(r*0.82)
             + vec3(0.083,0.035,0.039) * (0.23*falloff(r*0.65) + lip) * density);
    }
    return light;
  }

  // 星协的恒星风清空了云内侧，外侧残留冷尘。只让朝向致密云的一段壳壁被照亮。
  vec3 windBubble(vec2 p) {
    vec2 a = vec2(p.x + 0.32*p.y, p.y - 0.32*p.x) / vec2(0.142,0.081);
    float r = length(a);
    if (r > 2.25) return vec3(0.0);
    float front = smoothstep(-0.45,0.85,0.58*a.x - 0.87*a.y);
    vec3 q = vec3(p*3.6,0.47);
    float drift = field(q);
    float eddy = field(q*3.7 + 0.21*drift);
    float fiber = field(q*13.0 + vec3(0.18*eddy,0.26*drift,0.0));
    float wall = r - 1.0 + 0.39*drift + 0.19*eddy + 0.086*fiber;
    float density = clamp(0.54 + 0.68*drift + 0.84*eddy + 0.64*fiber,0.0,1.0);
    float rim = falloff(wall*20.0) + 0.27*falloff((wall+0.11+0.08*eddy)*28.0);
    float bank = falloff((wall-0.16)*3.4) * (1.0-0.86*falloff((wall-0.085)*13.0));
    vec3 gas = vec3(0.036,0.023,0.022)*(rim + 0.52*falloff(wall*6.3));
    vec3 dust = vec3(0.015,0.020,0.027)*bank;
    return front*density*density*(gas + dust) + vec3(0.006,0.009,0.014)*falloff(2.2*r);
  }

  void main() {
    vec3 d = normalize(vDir);
    // 深空只留极淡的高纬尘埃。按方向采样，绕行或经过天极不会出现接缝。
    float broad = field(d*0.86 + vec3(0.43,0.59,0.21));
    float fold = field(d.zxy*2.3 + 0.11*broad);
    vec3 q = d.yzx*6.7 + 0.23*fold + 0.37*broad;
    float wisp = field(q);
    float grain = field(q.zxy*3.9 + 0.28*wisp);
    float density = max(0.0, 0.22 + 0.52*broad + 0.55*fold + 0.27*wisp + 0.29*grain);
    float sheet = falloff(5.4*(fold + 0.41*wisp + 0.21*grain));
    vec3 night = vec3(0.0020,0.0028,0.0049);
    vec3 haze = vec3(0.009,0.012,0.017) * density*density * (0.25 + 0.75*sheet);
    if (d.z < -0.5) {
      haze += tidalTail(projectRay(d,uSource)) + windBubble(projectRay(d,uAssociation));
    }
    gl_FragColor = vec4(night + haze*visibility(vView), 1.0);
  }
`

export const fieldVertex = dimCenter + /* glsl */ `
  attribute vec3 aColor;
  attribute vec3 aShape;
  uniform float uDpr;
  uniform float uTime;
  varying vec3 vColor;
  varying float vSize;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vSize = aShape.x;
    float diameter = vSize * uDpr;
    gl_PointSize = max(2.0,diameter);
    float coverage = diameter / gl_PointSize;
    vColor = aColor * visibility(mv.xyz) * coverage * coverage * (0.98 + 0.02*sin(uTime*0.47+aShape.y));
  }
`

export const fieldFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vSize;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(p,p);
    if (r2 > 1.0) discard;
    float light = exp(-5.4*r2);
    if (vSize > 10.0) {
      light = 3.1*exp(-162.0*r2) + 0.038*exp(-10.0*r2);
    }
    gl_FragColor = vec4(vColor*light,1.0);
  }
`

export const galaxyVertex = dimCenter + /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aColor;
  attribute vec3 aShape;
  uniform vec2 uViewport;
  varying vec2 vCoord;
  varying vec3 vColor;
  varying vec3 vShape;
  void main() {
    vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
    gl_Position = projectionMatrix * mv;
    vCoord = vec2(position.x,-position.y);
    vColor = aColor * visibility(mv.xyz);
    // 把星系的长轴投影到当前视平面，保留随轨道镜头变化的倾角。
    vec3 axis = vec3(cos(aShape.y), sin(aShape.y), 0.0);
    vec3 d = normalize(aCenter);
    vec2 projected = (mat3(modelViewMatrix) * (axis - d*dot(d,axis))).xy;
    vShape = vec3(normalize(projected + vec2(1e-6)), aShape.z);
    float diameter = aShape.x * 0.5*uViewport.y*projectionMatrix[1][1] * length(aCenter) / max(1.0,-mv.z);
    gl_Position.xy += position.xy * (max(4.0,diameter) / uViewport) * gl_Position.w;
  }
`

export const galaxyFragment = /* glsl */ `
  uniform highp sampler3D uCloud;
  varying vec2 vCoord;
  varying vec3 vColor;
  varying vec3 vShape;

  vec3 galaxy(vec2 p) {
    vec2 q = mat2(vShape.xy,-vShape.y,vShape.x)*p;
    q.y /= vShape.z;
    float r = length(q);
    float bulge = exp(-18.0*length(q*vec2(1.0,0.62)));
    float clouds = textureLod(uCloud,vec3(q*1.8,vShape.z),0.0).r;
    float swirl = 0.5+0.5*cos(2.0*atan(q.y,q.x+1e-6) + 5.3*log(0.08+r)+clouds);
    float disk = exp(-4.4*r)*(0.41+swirl*swirl)*(0.52+clouds);
    float lane = 1.0 - 0.80*exp(-abs(q.y+0.025+0.09*clouds)*24.0);
    return (vec3(1.5,1.12,0.86)*bulge + vec3(0.31,0.52,0.96)*disk) * lane * (1.0-smoothstep(0.72,1.0,r));
  }
  void main() {
    if (dot(vCoord,vCoord) > 1.0) discard;
    gl_FragColor = vec4(vColor * galaxy(vCoord), 1.0);
  }
`
