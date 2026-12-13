/** 在天球方向上采样连续三维噪声，绕行和掠过两极时都没有贴图接缝。 */
export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  varying vec3 vView;
  void main() {
    vDir = position;
    // 保留相机的转动，去掉平移，令最远的星云保持在无穷远处。
    vView = mat3(modelViewMatrix) * position;
    gl_Position = projectionMatrix * vec4(vView, 1.0);
  }
`

export const skyFragment = /* glsl */ `
  uniform highp sampler3D uCloud;
  varying vec3 vDir;
  varying vec3 vView;

  float field(vec3 p) { return texture(uCloud, p).r - 0.5; }
  float falloff(float x) { return exp(-x*x); }

  void main() {
    vec3 d = normalize(vDir);
    // 大尺度卷曲、湍流和细纤维用不同方向采样，层层扰动下一层的坐标。
    float swell = field(0.86*d + vec3(0.43,0.59,0.21));
    float eddy = field(d.zxy*2.3 + 0.11*swell);
    vec3 q = d.yzx*6.7 + 0.23*eddy + 0.37*swell;
    float plume = field(q);
    float wisp = field(q.zxy*3.9 + 0.28*plume);
    float grain = field(vec3((d.x+0.42*d.y)*29.0,(d.y-0.42*d.x)*85.0,d.z*42.0) + wisp*0.26);
    float cloud = 0.46*swell + 0.40*eddy + 0.24*plume + 0.21*wisp + 0.14*grain;
    float ridge = 0.15*eddy + 0.061*plume + 0.023*wisp + 0.011*grain;

    // 两条倾斜的星云带在远方相交。较暗的一侧挖出尘埃带，另一侧留下逆光亮边。
    float north = d.y - 0.43*d.x + 0.336*d.z + 0.17*d.x*d.x + 0.24*swell + ridge;
    float south = d.y - 0.51*d.x - 0.514*d.z - 0.24*swell + ridge;
    float far = d.z + 0.57*d.x - 0.32*d.y + 0.31*eddy - ridge;
    float coast = min(abs(north),abs(south));
    float mist = 0.38*falloff(north*3.8) + 0.31*falloff(south*4.6) + 0.25*falloff(far*4.0);
    float folds = falloff((north-0.064)*12.0) + 0.75*falloff((south+0.05)*13.0) + 0.5*falloff(far*9.0);
    float lace = falloff((north-0.014)*59.0) + 0.76*falloff((south+0.012)*67.0);
    float dust = smoothstep(-0.16,0.13,cloud+0.23*plume) * falloff(coast*15.0);
    float knots = smoothstep(-0.31,0.36,cloud+0.18*wisp);
    vec3 cold = mix(vec3(0.014,0.024,0.115), vec3(0.022,0.16,0.32), smoothstep(-0.20,0.39,eddy+0.8*swell));
    vec3 warm = mix(vec3(0.048,0.021,0.13), vec3(0.29,0.086,0.054), smoothstep(-0.03,0.58,plume+0.65*eddy));
    float hue = smoothstep(-0.19,0.28,abs(north)-abs(south) + 0.2*swell);
    vec3 tint = mix(cold, warm, hue);
    vec3 nebula = tint * (mist + folds*0.65) * (0.10 + 0.96*knots*knots);
    nebula *= (1.0 - 0.86*dust);
    nebula += mix(vec3(0.13,0.37,0.61),vec3(0.49,0.23,0.14),hue)*lace*knots*knots*0.61;
    // 让透光的小尺度丝带从暗部跳出来，避免大块云团铺满整个视野。
    float pores = max(0.10, 0.76 + 0.34*grain + 0.27*wisp + 0.22*plume);
    nebula *= 0.60 * pores * pores;

    // 主星盘周围留出暗部，视角改变时避免星云叠亮银心和地图描边。
    float separation = smoothstep(0.16,0.485,length(normalize(vView).xy));
    vec3 night = vec3(0.0014,0.0026,0.007) + vec3(0.003,0.007,0.020) * (0.24 + cloud);
    gl_FragColor = vec4(night + nebula * (0.04+0.96*separation),1.0);
  }
`

const dimCenter = /* glsl */ `
  float visibility(vec3 mv) {
    return mix(0.05,1.0,smoothstep(0.12,0.37,length(normalize(mv).xy)));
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
    vColor = aColor * visibility(mv.xyz) * coverage * coverage * (0.88 + 0.12*sin(uTime*0.47+aShape.y));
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
      float spikes = exp(-85.0*min(abs(p.x),abs(p.y))) * (1.0-sqrt(r2));
      light = 3.1*exp(-204.0*r2) + 0.12*exp(-9.0*r2) + 0.69*spikes;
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
