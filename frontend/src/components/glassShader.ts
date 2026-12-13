// 局部坐标与 DOM 共用 CSS 像素，屏幕采样则使用绘图缓冲尺寸。
export const glassVertex = /* glsl */ `
uniform sampler2D galaxy;
uniform vec3 core;
varying vec2 local;
varying vec3 sight;
varying vec3 starlight;

void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * view;
  local = position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  sight = -view.xyz;

  // 银心附近的环境色每个顶点采样一次，不随面板的像素面积增加。
  vec2 c = core.xy * .5 + .5;
  vec3 light = texture2D(galaxy, c).rgb * .5;
  light += texture2D(galaxy, c + vec2(.014,.006)).rgb * .25;
  light += texture2D(galaxy, c - vec2(.014,.006)).rgb * .25;
  starlight = sqrt(max(light, vec3(0.))) * vec3(1., .88, .74);
}
`

export const glassFragment = /* glsl */ `
uniform mat3 normalMatrix;
uniform sampler2D galaxy;
uniform vec2 screenSize;
uniform vec2 halfSize;
uniform vec2 pointer;
uniform vec3 core;
uniform float transmission;
uniform float radius;
uniform float thickness;
varying vec2 local;
varying vec3 sight;
varying vec3 starlight;

float bell(float x) { return exp(-x*x); }

void main() {
  vec2 q = abs(local) - halfSize + radius;
  vec2 corner = max(q, vec2(0.));
  float d = length(corner) + min(max(q.x, q.y), 0.) - radius;
  float aa = max(.55, .65 * fwidth(d));
  vec2 uv = gl_FragCoord.xy / screenSize;
  vec2 p = local / halfSize;
  vec2 light = pointer * vec2(.42, -.35);
  vec3 cyan = vec3(.21, .83, 1.);
  float rim = 1. - smoothstep(.0, .98 + aa, abs(d));
  float alpha = 1. - smoothstep(-aa, aa, d);

  #ifndef FRONT
    // 基座只有一条外轮廓。内侧逐渐变暗，承接前板的投影。
    if (d > 23. || d < -28.) discard;
    float glow = exp(-abs(d) / 5.);
    vec3 base = mix(vec3(.005,.031,.065), vec3(.012,.14,.20), glow);
    base += cyan * (.22 * glow + .51 * rim);
    base += vec3(.53,.69,.79) * rim * bell((p.x + p.y*.27 + .45 - light.x) / .44);
    gl_FragColor = vec4(base, mix(.35 * glow, .92, alpha));
  #else
    if (d > aa) discard;
    // 圆角矩形的距离梯度给出边缘朝向。凸缘接近平面时折射量自然归零。
    vec2 edge = sign(local) * (length(corner) > .0001
      ? normalize(corner) : (q.x > q.y ? vec2(1.,0.) : vec2(0.,1.)));
    float bevel = exp(min(0., d) / thickness);
    vec3 n = normalize(normalMatrix * vec3(edge * bevel * 1.45, 1.));
    vec3 eye = normalize(sight);
    float fresnel = pow(1. - clamp(dot(n, eye), 0., 1.), 3.);
    vec3 ray = refract(-eye, n, 1. / 1.47);
    vec2 slope = ray.xy / max(.27, -ray.z);
    vec2 pixel = 1. / screenSize;
    vec2 sampleUV = uv + (slope + eye.xy / eye.z) * thickness * (1.2 + bevel) * pixel;
    // 相邻的双线性采样覆盖 3×3 邻域，避免将细星点拆成多个光斑。
    vec2 b = pixel * (.57 + bevel * .17);
    vec3 through = texture2D(galaxy, sampleUV + b).rgb;
    through += texture2D(galaxy, sampleUV - b).rgb;
    through += texture2D(galaxy, sampleUV + vec2(b.x, -b.y)).rgb;
    through += texture2D(galaxy, sampleUV + vec2(-b.x, b.y)).rgb;
    through *= .25;

    vec3 glass = vec3(.006,.062,.106) + sqrt(max(through, vec3(0.))) * vec3(.36,.50,.63) * transmission;
    vec2 h = p - light;
    float reflection = bell((h.x + .95) * .95) * bell((h.y - 1.21) * 1.45);
    float arc = length((h - vec2(-1.6, 1.9)) * vec2(.70, .85));
    glass += (vec3(.145,.29,.32) + vec3(.06,.115,.13) * bell((arc - 1.65)*7.)) * reflection * transmission;
    glass += vec3(.04,.115,.205) * bell((h.x - .96) * 1.1) * bell(h.y + 1.25);
    // 由右侧星光形成宽而淡的反光，只在朝向光源的凸缘聚成亮线。
    float towardCore = max(0., dot(edge, normalize(core.xy * .5 + .5 - uv + .0001)));
    float warm = bell((p.y + .05 - light.y) * 1.5) * towardCore;
    glass += starlight * warm * (.44 * bevel + .09 * rim);
    glass += starlight * .085 * bell((p.x - 1.08)*3.4) * bell((p.y - light.y*.6)*2.25);
    float spec = bell((p.x - .4 * p.y + .42 - light.x) * 2.1);
    glass += vec3(.21,.62,.77) * (bevel * .12 + fresnel * .4);
    glass += mix(cyan, vec3(.87,1.,1.), spec) * (rim * .79 + .21 * bell((d + 1.6) / 1.8));
    gl_FragColor = vec4(glass, alpha);
  #endif
}
`
