import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ShaderMaterial, type Mesh } from 'three';
import { PORTAL } from '../animations/portal';
import { NOISE_GLSL, TIME } from './shaders';

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uProgress;
  uniform float uMode;
  uniform float uTime;
  uniform float uAspect;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float n = noise2(vUv * 5.0 + uTime * 0.4) * 0.6 + noise2(vUv * 13.0 - uTime * 0.3) * 0.4;
    // a swirling distance field: the portal's edge is ragged and turns slowly
    float ang = atan(p.y, p.x);
    float v = length(p) * 1.25 + n * 0.35 + sin(ang * 5.0 + uTime * 2.0) * 0.03;
    float e = uProgress * 1.95 - 0.05;
    float inside = 1.0 - smoothstep(e - 0.035, e, v);
    float cover = uMode < 0.5 ? inside : 1.0 - inside;
    float fade = smoothstep(0.0, 0.08, uProgress) * (1.0 - smoothstep(0.88, 1.0, uProgress));
    // a thin bright gold rim, and a faint violet glow only on the open (outer) side
    float ring = exp(-pow((v - e) * 42.0, 2.0)) * fade;
    float outer = uMode < 0.5 ? step(e, v) : step(v, e);
    float halo = exp(-pow((v - e) * 9.0, 2.0)) * fade * 0.18 * outer;
    vec3 inner = mix(vec3(0.015, 0.015, 0.05), vec3(0.06, 0.04, 0.14), n);
    // swirling stars inside the portal
    vec2 sc = vUv * vec2(uAspect, 1.0) * 70.0;
    float sh = hash21(floor(sc));
    float stars = step(0.93, sh) * smoothstep(0.16, 0.0, length(fract(sc) - 0.5)) * (0.55 + 0.45 * sin(uTime * 3.0 + sh * 40.0));
    inner += vec3(0.85, 0.8, 1.0) * stars * 0.9;
    vec3 col = inner * cover * (1.0 - ring) + vec3(2.2, 1.35, 0.35) * ring + vec3(0.45, 0.25, 0.8) * halo;
    gl_FragColor = vec4(col, clamp(max(cover, ring + halo), 0.0, 1.0));
  }
`;

/** Draws the portal over everything, inside the scene so bloom lights up its gold edge. */
export function Portal() {
  const ref = useRef<Mesh>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uProgress: PORTAL.progress,
          uMode: PORTAL.mode,
          uTime: TIME,
          uAspect: { value: 1 },
        },
      }),
    [],
  );
  useFrame((s) => {
    const m = ref.current;
    if (!m) return;
    const p = PORTAL.progress.value;
    const mode = PORTAL.mode.value;
    m.visible = mode < 0.5 ? p > 0 : p < 1;
    mat.uniforms.uAspect.value = s.size.width / s.size.height;
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={9999} frustumCulled={false} visible={false} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
