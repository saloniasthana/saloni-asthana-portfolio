import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  ShaderMaterial,
  type Material,
  type Texture,
} from 'three';
import { NOISE_GLSL, TIME } from '../world/shaders';

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/* ───────────── the enchanted ceiling: a slow, living night sky ───────────── */

const vaultFragment = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform vec2 uCells;
  varying vec2 vUv;
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise2(p); p = p * 2.07 + 3.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 uv = vUv + vec2(0.0, uTime * 0.0035);
    vec3 col = mix(vec3(0.015, 0.02, 0.06), vec3(0.05, 0.04, 0.12), vUv.x * (1.0 - vUv.x) * 4.0);
    // drifting nebula clouds
    float n = fbm(uv * vec2(3.0, 5.0));
    col += vec3(0.22, 0.1, 0.36) * smoothstep(0.45, 0.85, n) * 0.55;
    col += vec3(0.05, 0.18, 0.28) * smoothstep(0.55, 0.9, fbm(uv * vec2(4.0, 6.0) + 7.0)) * 0.5;
    // stars on a grid, each placed randomly in its cell and twinkling at its own pace
    vec2 g = uv * uCells;
    vec2 id = floor(g);
    float h = hash21(id);
    vec2 p = fract(g) - vec2(hash21(id + 3.7), hash21(id + 9.1)) * 0.6 - 0.2;
    float star = step(0.9, h) * smoothstep(0.09, 0.0, length(p));
    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
    col += vec3(1.6, 1.55, 1.9) * star * tw * (0.5 + h);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function makeVaultMaterial(cells: [number, number]) {
  return new ShaderMaterial({
    vertexShader: uvVertex,
    fragmentShader: vaultFragment,
    side: BackSide,
    uniforms: { uTime: TIME, uCells: { value: cells } },
  });
}

/* ───────────── leaded-glass windows lit by the moon ───────────── */

const glassFragment = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    // diamond leading: vUv is in metres across the window shape
    vec2 q = vec2(vUv.x + vUv.y, vUv.y - vUv.x) * 3.2;
    vec2 f = abs(fract(q) - 0.5);
    float lead = smoothstep(0.43, 0.48, max(f.x, f.y));
    float pane = 0.75 + 0.5 * hash21(floor(q));
    float shimmer = 0.9 + 0.1 * sin(uTime * 0.6 + vUv.y * 2.0);
    vec3 col = uColor * pane * shimmer * (0.75 + 0.35 * vUv.y / 4.0);
    gl_FragColor = vec4(mix(col, vec3(0.02, 0.02, 0.04), lead), 1.0);
  }
`;

export function makeGlassMaterial(color: string, strength = 1.6) {
  return new ShaderMaterial({
    vertexShader: uvVertex,
    fragmentShader: glassFragment,
    uniforms: {
      uTime: TIME,
      uColor: { value: new Color(color).multiplyScalar(strength) },
    },
  });
}

/* ───────────── banners that sway in a gentle draught ───────────── */

const bannerVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float hang = 1.0 - uv.y; // 0 at the rod, 1 at the tips
    p.z += sin(uTime * 1.1 + uSeed * 6.0 + uv.y * 3.0) * 0.12 * hang * hang;
    p.x += sin(uTime * 0.7 + uSeed * 3.0) * 0.05 * hang;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const bannerFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uGlow;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.5) discard;
    gl_FragColor = vec4(c.rgb * (0.85 + uGlow), 1.0);
    #include <colorspace_fragment>
  }
`;

export function makeBannerMaterial(map: Texture, seed: number) {
  return new ShaderMaterial({
    vertexShader: bannerVertex,
    fragmentShader: bannerFragment,
    side: DoubleSide,
    uniforms: { uTime: TIME, uSeed: { value: seed }, uMap: { value: map }, uGlow: { value: 0 } },
  });
}

/* ───────────── crystals: fresnel rim, inner glow and a slow swirl ───────────── */

const crystalVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const crystalFragment = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uBoost;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.0);
    float swirl = noise2(vPos.xz * 3.0 + vec2(vPos.y * 2.0 + uTime * 0.35, -uTime * 0.2));
    swirl += 0.5 * noise2(vPos.xy * 6.0 - uTime * 0.3);
    vec3 core = uColor * (0.25 + 0.55 * swirl);
    vec3 col = core + uColor * fres * 1.8 + vec3(1.0) * pow(fres, 5.0) * 0.9;
    gl_FragColor = vec4(col * uBoost, 1.0);
  }
`;

export function makeCrystalMaterial(color: string) {
  return new ShaderMaterial({
    vertexShader: crystalVertex,
    fragmentShader: crystalFragment,
    uniforms: {
      uTime: TIME,
      uColor: { value: new Color(color).multiplyScalar(1.4) },
      uBoost: { value: 1 },
    },
  });
}

/* ───────────── a moonbeam falling through the oculus ───────────── */

const beamVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const beamFragment = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    float streaks = 0.6 + 0.4 * noise2(vec2(vUv.x * 40.0, vUv.y * 2.0 - uTime * 0.15));
    float a = pow(vFacing, 2.0) * mix(0.02, 0.16, vUv.y) * streaks;
    gl_FragColor = vec4(vec3(0.6, 0.72, 1.0) * a, a);
  }
`;

export function makeBeamMaterial() {
  return new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { uTime: TIME },
  });
}

/* ───────────── floating candles: each bobs and flickers on its own ───────────── */

/**
 * Adds a gentle bob to an instanced material and, for flames, a flicker that
 * stretches the flame from its base. Every candle's timing comes from a hash
 * of its position, so wax and flame (same instance matrix) move together.
 */
export function withCandleMotion<T extends Material>(material: T, flame: boolean, flameBase = 0): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = TIME;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          float h = fract(sin(dot(ip, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          ${
            flame
              ? `float flick = 0.8 + 0.2 * sin(uTime * (9.0 + h * 5.0) + h * 30.0) * sin(uTime * (3.1 + h) + h * 7.0);
          transformed.y = ${flameBase.toFixed(3)} + (transformed.y - ${flameBase.toFixed(3)}) * flick;
          transformed.xz *= 0.85 + 0.15 * flick;`
              : ''
          }
          transformed.y += sin(uTime * (0.6 + h * 0.5) + h * 6.283) * 0.07;
        #endif`,
      );
  };
  material.customProgramCacheKey = () => (flame ? 'candle-flame' : 'candle-wax');
  return material;
}
