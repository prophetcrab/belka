export const shellVertex = /* glsl */ `
  attribute vec3 aEdge;
  attribute float aCell;
  attribute float aFace;
  varying vec3 vEdge;
  varying float vFace;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying vec3 vEye;
  varying float vCell;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    vPosition = position;
    vEdge = aEdge;
    vFace = aFace;
    vCell = aCell;
    vNormal = normalMatrix * normal;
    vEye = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

// 只高亮当前航区，沿用自身的材质和配色。
const hoverGLSL = /* glsl */ `
  uniform vec4 uHover;
  varying float vCell;

  float hovered() {
    return 1. - step(.5, abs(vCell - uHover.w));
  }
`

export const editorVertex = /* glsl */ `
  attribute float aCell;
  varying float vCell;
  varying vec3 vBase;
  void main() {
    vCell = aCell;
    vBase = color;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const editorFragment = /* glsl */ `
  ${hoverGLSL}
  varying vec3 vBase;
  void main() {
    float hot = hovered();
    vec3 lit = vBase * (1. + .52 * hot) + vec3(.14, .12, .085) * hot;
    gl_FragColor = vec4(lit, .75 + .14 * hot);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const shellFragment = /* glsl */ `
  ${hoverGLSL}
  varying vec3 vPosition;
  uniform vec4 uOrigin; // 分区中心与扫描半径
  uniform vec4 uTint;   // 所属星区的边界色
  uniform vec3 uView;   // 入场进度、流光相位、像素比
  varying vec3 vEdge;
  varying float vFace;
  varying vec3 vNormal;
  varying vec3 vEye;

  void main() {
    float hot = hovered();
    float detail = 1. - smoothstep(5., 18., length(vEye));
    // 按屏幕像素计算边宽，轮廓和航区内部分界用不同的明度与宽度。
    vec3 dx = dFdx(vEdge), dy = dFdy(vEdge);
    vec3 px = abs(vEdge) / max(sqrt(dx * dx + dy * dy) * uView.z, vec3(0.00001));
    vec3 border = 1. - step(vec3(0.), vEdge);
    float width = 1.12 + .48 * detail + .65 * hot;
    vec3 stroke = 1. - smoothstep(vec3(.10), vec3(width) + 1.08 * border, px);
    float edge = max(stroke.x, max(stroke.y, stroke.z));
    float rim = min(1., dot(stroke, border));
    float bevel = 1. - smoothstep(.0, 2.6, min(px.x, min(px.y, px.z)));

    float wave = (uView.x * 1.36 - length(vPosition - uOrigin.xyz) / uOrigin.w);
    float show = smoothstep(0., .22, wave);
    float crest = 1. - smoothstep(0., .19, abs(wave - .14));
    vec3 normal = normalize(vNormal);
    float spec = 1. - abs(dot(normal, normalize(vEye)));
    float fresnel = spec * spec;
    float facing = .5 + .5 * dot(normal, vec3(-.48, .8, .36));
    float shade = fract(vCell * .618034);
    float drift = dot(vPosition.xz - uOrigin.xz, vec2(.94, .34)) * 1.38 - uView.y;
    float glint = uView.y < 0. ? 0. : pow(max(cos(drift), 0.), 28.);
    vec3 tint = mix(vec3(.017,.058,.23), vec3(.007,.198,.37), shade);
    vec3 ice = mix(vec3(.10,.42,.87), vec3(.21,.79,1.), shade);
    tint = mix(tint, uTint.rgb * (.21 + .20 * shade), .88 * uTint.a);
    ice = mix(ice, uTint.rgb * (.65 + .35 * shade), .86 * uTint.a);
    vec3 outline = mix(vec3(.47,.87,1.), uTint.rgb, .76 * uTint.a);
    vec3 light = mix(ice, outline, rim + (1. - rim) * crest);
    // 外侧壁压暗、缝内再降一级，让透明顶面和侧壁在银心的亮背景上也能分开。
    float side = step(.5, vFace);
    float inner = step(1.5, vFace);
    float glass = .25 + .08 * shade + .16 * detail + .1 * fresnel + .08 * crest;
    float shine = .26 + .22 * detail + .10 * fresnel + .78 * rim + .36 * crest + .105 * glint;
    vec3 rgb = tint * (.15 + .12 * detail) * (.60 + .66 * facing);
    rgb += vec3(.30,.77,.95) * (.04 * fresnel + .012 * glint + .06 * crest);
    glass = mix(glass, .54 + .12 * inner + .08 * detail, side);
    rgb = mix(rgb, tint * (.085 + .20 * facing) * (1. - .36 * inner), side);
    // 星区外圈保留宽亮边；相邻航区之间由亮棱、暗缝和另一侧亮棱组成。
    vec3 ridge = mix(light, vec3(.88, .95, 1.), .16 + .14 * rim);
    rgb += ridge * (edge * shine + bevel * (.022 + .045 * detail + .06 * crest))
      * (1. - inner * (.79 - .22 * detail - .24 * hot));

    if (hot > 0.) {
      // 原色描边和指针下的玻璃反光，不影响相邻航区。
      float reflection = dot(vPosition.xz - uHover.xz, vec2(.81,.59)) + .043;
      float streak = 1. - smoothstep(.0, .055, abs(reflection));
      vec3 pearl = vec3(1., .89, .69);
      rgb += (tint * .42 + pearl * (.094 + .09 * streak)) * (1. - .56 * side);
      rgb += pearl * (.59 * edge + .13 * bevel);
      glass = min(.88, glass + .16);
    }

    // 预乘混合让细棱自发光，面内保留背景星光。
    gl_FragColor = vec4(rgb, glass + .10 * edge) * show;
  }
`
