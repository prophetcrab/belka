export const bodyVertex = /* glsl */ `
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec3 vEye;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vPoint = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vEye = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

// 直接在球面三维坐标上采样，极点和经度接缝处不会拉伸纹理。
const noise = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float field(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3. - 2. * f);
    vec2 s = vec2(0., 1.);
    return mix(
      mix(mix(hash(i), hash(i+s.yxx), f.x), mix(hash(i+s.xyx), hash(i+s.yyx), f.x), f.y),
      mix(mix(hash(i+s.xxy), hash(i+s.yxy), f.x), mix(hash(i+s.xyy), hash(i+1.), f.x), f.y), f.z);
  }
  float terrain(vec3 p) {
    float v = 0.;
    float amplitude = .53;
    for (int i=0; i<5; i++) {
      v += amplitude * field(p);
      p = p * 2.09 + vec3(1.7, 8., 3.);
      amplitude *= .48;
    }
    return v;
  }
`

export const bodyFragment = /* glsl */ `
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec3 vEye;
  uniform vec3 uTint;
  uniform vec3 uLight;
  uniform float uSeed;
  uniform int uType;
  uniform float uTime;
  ${noise}
  void main() {
    vec3 p = normalize(vPoint);
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(vEye);
    float facing = max(0., dot(eye, n));
    float rim = pow(1. - facing, 2.6);
    vec3 q = p + uSeed;
    // 全系视图中的天体可能只有十几个像素，淡出无法分辨的高频细节，避免自转时闪烁。
    float pixel = length(fwidth(p));
    float detail = 1. - smoothstep(.025, .18, pixel);
    float a = terrain(q * 3.1);
    float b = mix(.5, terrain(q * 13. + a), detail);
    float small = mix(.5, field(q * 145.), 1. - smoothstep(.008, .04, pixel));
    float relief = a * .7 + b * .24 + .06 * small;
    vec3 col;
    if (uType >= 10) {
      // 10 主序星，11 白矮星，12 中子星，13 黑洞。
      float cell = mix(.48, terrain(q * 23. + 2.5 * a + vec3(0., uTime * .038, 0.)), detail);
      float plasma = .24 + .96 * cell + .44 * b + .12 * small;
      col = mix(uTint * uTint, uTint, smoothstep(.52, 1.13, plasma));
      col = mix(col, vec3(1., .99, .92), .68 * smoothstep(.98, 1.52, plasma));
      col *= (.4 + .87 * pow(facing, .46)) * pow(plasma, 2.3);
      col *= 1. - .8 * smoothstep(.65, .73, relief);
      col += uTint * .65 * rim;
      if (uType == 11) col = uTint * (.65 + .68 * facing + .16 * cell);
      if (uType == 12) col = uTint * (1.25 + b) + vec3(.1, .24, .38) * abs(p.y);
      if (uType == 13) col = vec3(.001, .001, .004) + vec3(1., .52, .2) * pow(1. - facing, 8.);
    } else {
      float sun = dot(normalize(uLight), n);
      float day = smoothstep(-.15, .13, sun);
      float lat = abs(p.y);
      float sea = 0.;
      float air = .25;
      vec3 glow = vec3(0.);
      vec3 base = uTint;
      if (uType == 0 || uType == 6 || uType == 7) {
        float level = uType == 6 ? .68 : uType == 7 ? .39 : .49;
        sea = 1. - smoothstep(level, level + .015, relief);
        vec3 ocean = mix(vec3(.005,.037,.15), vec3(.012,.34,.51), smoothstep(level - .125, level, relief));
        vec3 land = mix(vec3(.035,.17,.064), vec3(.33,.48,.15), smoothstep(.38,.59,b));
        if (uType == 7) land *= vec3(.62,1.1,.85);
        land = mix(land, vec3(.58,.42,.19), smoothstep(.56,.69,relief) * (uType == 7 ? .22 : 1.));
        base = mix(land, ocean, sea);
        base = mix(base, vec3(.8,.91,1.), smoothstep(.89,.98,lat + b * .065));
        float vapor = terrain(q * vec3(4.2,7.,4.2) + vec3(b * .82, 0., uTime * .01));
        base = mix(base, vec3(.95,.98,1.), smoothstep(.53,.69,vapor) * .82);
        air = 1.3;
      } else if (uType == 1) {
        float crater = abs(field(q * 11.) - .31);
        base *= (.25 + .93 * b + .26 * small) * (.54 + .7 * a);
        base *= 1. + .4 * (1. - smoothstep(.006,.031,crater));
        air = .04;
      } else if (uType == 2) {
        float dune = sin(128. * p.y + 30. * a + 8. * b);
        base = mix(vec3(.31,.075,.016), uTint, relief + .066 * dune);
        air = .55;
      } else if (uType == 3) {
        float band = p.y * 53. + 1.9 * b + 4.2 * a;
        float t = .5 + .27 * sin(band) * (1. - smoothstep(.04, .16, pixel));
        t += detail * (.12 * sin(band * 3.5) + .085 * sin(band * 10.));
        base = mix(vec3(.17,.055,.031), vec3(.99,.81,.53), t);
        base = mix(base, vec3(.79,.84,.96), smoothstep(.58,.76,a) * .76);
        float storm = length((p.xy - vec2(.22,-.24)) * vec2(1.,2.3)) + .036 * b;
        if (p.z > 0.) base = mix(vec3(.61,.12,.044) * (.8 + .26 * sin(storm * 150.)), base, smoothstep(.135,.16,storm));
        air = .72;
      } else if (uType == 4) {
        float cracks = abs(terrain(q * 5. + .68*b) - .52);
        base = vec3(.12,.055,.046) * (.32 + b);
        glow = vec3(1.,.097,.004) * (1.-smoothstep(.003,.037,cracks)) * (1.15+b);
        glow += vec3(1.,.53,.03) * (1.-smoothstep(0.,.008,cracks));
        glow += vec3(.25,.017,.001) * rim;
      } else if (uType == 5) {
        float fissure = abs(terrain(q * 6. + a) - .4);
        base = mix(vec3(.02,.21,.38),vec3(.84,.96,1.),smoothstep(.002,.05,fissure)) * (relief+.47);
        air = .86;
      } else {
        vec2 uv = vec2(atan(p.z,p.x), asin(clamp(p.y,-1.,1.)));
        vec2 tile = uv * 37.;
        float block = hash(vec3(floor(tile), uSeed));
        vec2 border = abs(fract(tile) - .5);
        float line = smoothstep(.45,.49,max(border.x, border.y));
        base = mix(vec3(.032,.053,.078), vec3(.33,.4,.46), block * .82) * (1.-.88 * line);
        glow = uTint * smoothstep(.41,.58, a) * (.8*line + step(.65,small) * block) * (1.5 - day);
        base *= .58 + .42 * b;
      }
      float shine = pow(max(0., dot(reflect(-normalize(uLight), n), eye)), 50.) * sea;
      col = base * (.057 + 1.15 * max(0.,sun)) + glow + vec3(.46,.68,.9) * shine;
      col += mix(vec3(.11,.4,1.),uTint,.36) * rim * air * (.24 + .76 * day);
    }
    gl_FragColor = vec4(col,1.);
    #include <colorspace_fragment>
  }
`

export const ringVertex = /* glsl */ `
  varying vec3 vDisk;
  void main() {
    vDisk = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const ringFragment = /* glsl */ `
  varying vec3 vDisk;
  uniform bool uHot;
  uniform float uTime;
  void main() {
    float r = length(vDisk.xy);
    float t = atan(vDisk.y, vDisk.x);
    float pixels = fwidth(r);
    float band = .56 + .2 * sin(49.*r) * (1.-smoothstep(.03,.09,pixels));
    band += (.19 * sin(122.*r) + .07 * sin(307.*r)) * (1.-smoothstep(.009,.04,pixels));
    vec3 color = mix(vec3(.39,.255,.17), vec3(.94,.83,.65), band);
    float alpha = (.38 + .49 * band) * smoothstep(1.12,1.27,r) * (1.-smoothstep(1.76,1.86,r));
    if (abs(r - 1.56) < .036 || abs(r - 1.69) < .012) alpha *= .08;
    if (uHot) {
      float spiral = sin(4.*t - uTime * 1.8 + 17.*r);
      color = mix(vec3(1.,.11,.014),vec3(1.,.96,.64),1.-smoothstep(1.,1.7,r)) * (1.35 + .6 * cos(t));
      alpha = (.77 + .27 * band + .15 * spiral) * (1.-smoothstep(1.2,2.62,r));
    }
    gl_FragColor = vec4(color,alpha);
    #include <colorspace_fragment>
  }
`
