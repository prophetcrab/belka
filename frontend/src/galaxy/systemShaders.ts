import { stellarGas } from './diskShaders'
import { SYSTEM } from './stellarSystems'

const varying = /* glsl */ `
  flat varying int vType;
  varying vec3 vAxis;
  varying vec3 vLight;
  varying vec2 vPhase;
  varying float vVisibility;
`

export const systemVertex = stellarGas + varying + /* glsl */ `
  attribute vec3 aAxis;
  attribute vec4 aParams;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * eye;
    float depth = max(-eye.z, 0.1);
    float scale = clamp(pow(17.0 / depth, 0.82), 0.5, 4.0);
    // 全景下只留下微弱的星点，推近时才逐渐显露风泡、喷流和吸积盘。
    gl_PointSize = clamp(aParams.y * uPixels * scale * mix(0.63, 0.94, uNear), 3.0, 164.0);
    vType = int(aParams.x);
    vAxis = mat3(modelViewMatrix) * aAxis;
    vec3 ray = normalize(-eye.xyz * mat3(modelViewMatrix));
    float dust = opticalDepth(position, ray, length(eye.xyz));
    vec3 transmission = transmittance(dust);
    float fade = smoothstep(0.25, 1.6, depth) * uLight * backgroundWeight(position);
    vLight = transmission * fade * aParams.w * mix(0.39, 0.86, uNear);
    // 远处只能分辨盘上的亮弧，暗影也随尘埃消光衰减。
    vVisibility = transmission.r * fade * uNear * smoothstep(7.0, 48.0, gl_PointSize);
    // uTime 按 2π 循环。用整数倍频，减少动态效果或编辑器静态模式下沿用初相位。
    float speed = vType == ${SYSTEM.pulsar} ? 44.0 : 3.0;
    float rate = speed + floor(fract(aParams.z) * speed * 0.5);
    vPhase = vec2(aParams.z, aParams.z + rate * uTime);
  }
`

export const systemFragment = varying + /* glsl */ `
  uniform highp sampler3D uGas;

  float bell(float x) { return exp(-x*x); }
  float cloud(vec2 p) {
    vec3 uv = vec3(p * 0.42, vPhase.x);
    return 0.7 * textureLod(uGas, uv, 0.0).r + 0.3 * textureLod(uGas, uv * 2.7, 0.0).r;
  }
  float star(vec2 p) {
    float d = dot(p,p);
    return 2.7 * exp(-d * 156.0) + 0.36 * exp(-d * 23.0) + 0.065 * exp(-d * 5.0);
  }

  // 蓝白热星周围的风泡，破碎的外层气体和内侧亮缘共用密度起伏。
  vec3 windBubble(vec2 p) {
    vec2 q = (p + vec2(0.07, 0.025)) * vec2(1.1, 0.92);
    float n = cloud(q);
    float r = length(q) + 0.23 * (n - 0.5);
    float shell = bell((r - 0.60) * 13.0) + 0.52 * bell((r - 0.51) * 25.0);
    vec3 front = vec3(0.18, 0.83, 1.0) * shell * n*n * (0.64 + 0.54 * q.x);
    vec3 knots = vec3(1.0, 0.24, 0.13) * bell((r - 0.70) * 10.0) * n*n*n * 0.72;
    return front + knots + vec3(0.44, 0.69, 1.0) * (star(p) + 0.13 * n * bell(1.8 * r));
  }

  // 原恒星两侧的散射光锥由赤道尘带隔开，窄喷流沿极轴延伸。
  vec3 outflow(vec2 p, float tilt) {
    float n = cloud(p);
    float y = abs(p.y) / (0.55 + 0.45*tilt);
    float width = 0.055 + 0.46 * y;
    float wall = bell(3.6 * (abs(p.x) / width - 0.82 + 0.38 * (n - 0.5)));
    float cone = (wall + 0.69 * bell(p.x/width)) * bell(2.15*y) * smoothstep(0.015, 0.12, y);
    float jet = bell(35.0*p.x) * bell(1.6*y) * (0.22 + 0.62*n);
    vec3 glow = vec3(1.0, 0.38, 0.085) * (star(p*1.12) + cone * (0.3 + 0.85*n));
    return glow + vec3(0.42, 0.73, 1.0) * jet + vec3(0.55, 0.12, 0.045) * n * bell(length(p)*2.5);
  }

  vec3 pulsar(vec2 p, float tilt) {
    float pulse = pow(0.5 + 0.5 * cos(vPhase.y), 4.0);
    float y = abs(p.y) / (0.28 + 0.72*tilt);
    float beam = bell(p.x / (0.038 + y * 0.024)) * bell(1.96*y);
    float torus = length(vec2(p.x, p.y / (1.0 - 0.68*tilt)));
    float ring = bell(17.0 * (torus - 0.34));
    vec3 jets = vec3(0.24, 0.67, 1.0) * (beam * (0.55 + 0.8*pulse) + ring * 0.19);
    return jets + vec3(0.52, 0.83, 1.0) * star(p*1.13) * (1.0 + 0.65*pulse);
  }

  vec3 binaryPair(vec2 p) {
    // 圆轨道按倾角投影成椭圆，两颗星围绕共同质心运动。
    vec2 orbit = vec2(cos(vPhase.y), sin(vPhase.y)*vAxis.z);
    vec3 a = vec3(0.55, 0.76, 1.0) * star((p + 0.18*orbit) * 0.72);
    vec3 b = vec3(1.0, 0.45, 0.16) * star((p - 0.36*orbit) * 0.87);
    return a + b;
  }

  // 吸积盘的近似投影。迎向观察者的一侧更亮，背面光带绕过暗影上沿。
  vec3 accretion(vec2 p, float tilt, out float shadow) {
    float r = length(p);
    float angle = atan(p.y, p.x + 0.00001);
    float height = 0.095 + 0.905 * abs(vAxis.z);
    float radial = length(vec2(p.x, p.y / height));
    float asym = 1.0 - 0.64 * tilt * p.x / max(r, 0.01);
    float spiral = 0.85 + 0.15 * sin(48.0 * radial - 2.0 * angle + vPhase.y);
    float band = bell((radial - 0.42) * 3.7) * spiral;
    float inner = bell((radial - 0.32) * 17.0);
    float arc = bell((r - 0.211) * 31.0) * (0.54 + 0.44 * p.y / max(r,0.01));
    shadow = (1.0 - smoothstep(0.15, 0.20, r)) * vVisibility;
    float edge = smoothstep(0.15, 0.212, r);
    vec3 hot = vec3(1.0, 0.74, 0.46) * (arc + inner * 1.15);
    vec3 disk = vec3(1.0, 0.25, 0.045) * (0.55*band + 0.11*bell(2.0*r));
    return edge * asym * (hot + disk);
  }

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
    float r = length(p);
    if (r > 1.0) discard;
    float tilt = length(vAxis.xy);
    vec2 axis = tilt > 0.0001 ? vAxis.xy / tilt : vec2(0.0, 1.0);
    vec2 q = vec2(dot(p, vec2(axis.y, -axis.x)), dot(p, axis));
    vec3 emission;
    float shadow = 0.0;
    if (vType == ${SYSTEM.wolfRayet}) emission = windBubble(q);
    else if (vType == ${SYSTEM.protostar}) emission = outflow(q, tilt);
    else if (vType == ${SYSTEM.pulsar}) emission = pulsar(q, tilt);
    else if (vType == ${SYSTEM.binary}) emission = binaryPair(q);
    else emission = accretion(q, tilt, shadow);
    gl_FragColor = vec4(vLight * emission * (1.0 - smoothstep(0.78, 1.0, r)), shadow);
  }
`
