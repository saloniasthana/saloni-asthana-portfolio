import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
} from 'three';

/**
 * One shared time uniform: every animated shader (water, clouds, flags, sky)
 * references this same object, so a single useFrame keeps them all in step.
 */
export const TIME = { value: 0 };

/* ───────────── shared GLSL helpers ───────────── */

export const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
`;

/* ───────────── flowing water: waterfalls and streams ───────────── */

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uSpeed;
  uniform float uScale;
  uniform float uFadeEnd;
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main() {
    // uv.y runs 1 → 0 in the direction of flow
    float flow = vUv.y * uScale + uTime * uSpeed;
    float streaks = noise2(vec2(vUv.x * 16.0, flow));
    streaks = smoothstep(0.42, 0.95, streaks);
    float foam = noise2(vec2(vUv.x * 40.0, flow * 2.3));
    float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float fade = mix(1.0, smoothstep(0.0, 0.45, vUv.y), uFadeEnd);
    vec3 col = mix(uColor, vec3(1.9, 2.1, 2.3), streaks * 0.85 + foam * 0.1);
    float a = (0.38 + 0.55 * streaks) * edge * fade;
    gl_FragColor = vec4(col, a);
  }
`;

export function makeWaterMaterial(opts: { speed: number; scale: number; fadeEnd: boolean }) {
  return new ShaderMaterial({
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uTime: TIME,
      uColor: { value: new Color('#5fb4ff').multiplyScalar(1.1) },
      uSpeed: { value: opts.speed },
      uScale: { value: opts.scale },
      uFadeEnd: { value: opts.fadeEnd ? 1 : 0 },
    },
  });
}

/* ───────────── waving pennant flags ───────────── */

const flagVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying float vX;
  void main() {
    vec3 p = position;
    // x = 0 at the pole; the wave grows toward the tip
    float k = p.x / 0.7;
    p.z += sin(p.x * 9.0 - uTime * 5.0 + uPhase) * 0.07 * k;
    p.y += sin(p.x * 6.0 - uTime * 3.0 + uPhase) * 0.025 * k;
    vX = k;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const flagFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vX;
  void main() {
    vec3 col = uColor * (0.75 + 0.35 * (1.0 - vX));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const flagCache = new Map<string, ShaderMaterial>();
export function getFlagMaterial(color: string): ShaderMaterial {
  const key = color;
  let m = flagCache.get(key);
  if (!m) {
    m = new ShaderMaterial({
      vertexShader: flagVertex,
      fragmentShader: flagFragment,
      side: DoubleSide,
      uniforms: {
        uTime: TIME,
        uPhase: { value: flagCache.size * 1.7 },
        uColor: { value: new Color(color) },
      },
    });
    flagCache.set(key, m);
  }
  return m;
}

/* ───────────── soft billboard clouds (instanced) ───────────── */

let cloudTex: Texture | null = null;
/** A puffy cloud sprite painted on a canvas from overlapping soft circles. */
export function getCloudTexture(): Texture {
  if (cloudTex) return cloudTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const puffs: [number, number, number][] = [
    [0.5, 0.55, 0.32],
    [0.33, 0.6, 0.22],
    [0.67, 0.6, 0.24],
    [0.42, 0.45, 0.22],
    [0.6, 0.44, 0.2],
    [0.24, 0.66, 0.15],
    [0.78, 0.66, 0.15],
  ];
  for (const [x, y, r] of puffs) {
    const grd = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }
  cloudTex = new CanvasTexture(c);
  cloudTex.colorSpace = SRGBColorSpace;
  return cloudTex;
}

const cloudVertex = /* glsl */ `
  uniform float uTime;
  attribute float aSeed;
  varying vec2 vUv;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float size = length(instanceMatrix[0].xyz);
    // slow drift, each cloud on its own rhythm
    mv.x += sin(uTime * 0.04 + aSeed * 6.28) * 1.4;
    mv.y += sin(uTime * 0.07 + aSeed * 3.1) * 0.25;
    float c = cos(aSeed * 6.28), s = sin(aSeed * 6.28);
    vec2 q = mat2(c, -s, s, c) * position.xy;
    mv.xy += q * size;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const cloudFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uShadow;
  uniform vec3 uLight;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    // moonlit tops, shadowed bellies
    vec3 col = mix(uShadow, uLight, smoothstep(0.25, 0.9, vUv.y));
    float near = smoothstep(4.0, 14.0, vDepth); // fade when the camera flies through
    gl_FragColor = vec4(col, t.a * uOpacity * near);
    #include <colorspace_fragment>
  }
`;

export function makeCloudMaterial(opts: { shadow: string; light: string; opacity: number; additive?: boolean }) {
  return new ShaderMaterial({
    vertexShader: cloudVertex,
    fragmentShader: cloudFragment,
    transparent: true,
    depthWrite: false,
    ...(opts.additive ? { blending: AdditiveBlending } : {}),
    uniforms: {
      uTime: TIME,
      uMap: { value: getCloudTexture() },
      uShadow: { value: new Color(opts.shadow) },
      uLight: { value: new Color(opts.light) },
      uOpacity: { value: opts.opacity },
    },
  });
}
