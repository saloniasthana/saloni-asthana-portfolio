import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Stars } from '@react-three/drei';
import { AdditiveBlending, BackSide, Color, ShaderMaterial, type Group } from 'three';
import { NOISE_GLSL } from './shaders';

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  ${NOISE_GLSL}
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise2(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return v;
  }
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBand;
  uniform vec3 uBottom;
  uniform float uTime;
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
    col = mix(uBottom, col, smoothstep(-0.35, 0.0, h));
    // violet haze hugging the horizon, breathing very slowly
    float band = exp(-abs(h - 0.04) * 9.0) * (0.55 + 0.08 * sin(uTime * 0.15));
    col += uBand * band;
    // a soft milky band arching across the sky, dusted with nebula clouds
    vec3 d = normalize(vDir);
    vec2 p = vec2(atan(d.x, d.z), asin(clamp(d.y, -1.0, 1.0)));
    float arc = d.y - 0.32 * sin(p.x + 0.9) - 0.2;
    float milky = exp(-arc * arc * 22.0) * smoothstep(0.0, 0.25, h);
    float n = fbm(p * vec2(2.2, 3.4) + uTime * 0.004);
    float m = fbm(p * vec2(5.0, 7.0) - 3.0);
    col += vec3(0.32, 0.26, 0.55) * milky * (0.25 + 0.75 * n) * 0.55;
    col += vec3(0.75, 0.78, 1.0) * milky * pow(m, 3.0) * 0.35;
    // two drifting nebula patches: violet and teal
    float neb1 = smoothstep(0.45, 0.85, fbm(p * 1.6 + vec2(1.3, 0.2))) * smoothstep(0.05, 0.4, h);
    float neb2 = smoothstep(0.5, 0.9, fbm(p * 1.9 + vec2(-4.0, 2.7))) * smoothstep(0.1, 0.5, h);
    col += vec3(0.42, 0.16, 0.5) * neb1 * 0.32 + vec3(0.08, 0.32, 0.42) * neb2 * 0.26;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float d = distance(vUv, vec2(0.5));
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.6) * 0.7;
    gl_FragColor = vec4(uColor * a, a);
    #include <colorspace_fragment>
  }
`;

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MOON_COLOR = new Color('#f4ecd4').multiplyScalar(2.2);

export const MOON_POSITION: [number, number, number] = [-58, 44, -118];

export function Sky() {
  const sky = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new Color('#04061a') },
          uHorizon: { value: new Color('#1b1648') },
          uBand: { value: new Color('#4a2a7a') },
          uBottom: { value: new Color('#070915') },
          uTime: { value: 0 },
        },
      }),
    [],
  );
  const halo = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: uvVertex,
        fragmentShader: haloFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color('#bcc8ff') } },
      }),
    [],
  );
  const starsRef = useRef<Group>(null);
  useFrame((state, dt) => {
    sky.uniforms.uTime.value = state.clock.elapsedTime;
    if (starsRef.current) starsRef.current.rotation.y += dt * 0.004;
  });

  return (
    <>
      <mesh material={sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[220, 32, 16]} />
      </mesh>
      <group ref={starsRef}>
        <Stars radius={140} depth={60} count={5000} factor={5} saturation={0.15} fade speed={0.6} />
      </group>
      <group position={MOON_POSITION}>
        <mesh>
          <sphereGeometry args={[6, 24, 16]} />
          <meshBasicMaterial color={MOON_COLOR} fog={false} toneMapped={false} />
        </mesh>
        <Billboard>
          <mesh material={halo}>
            <planeGeometry args={[46, 46]} />
          </mesh>
        </Billboard>
      </group>
    </>
  );
}

export function Lights({ shadows = false }: { shadows?: boolean }) {
  return (
    <>
      <hemisphereLight args={['#8090e6', '#1b1533', 1.1]} />
      {/* key: cool moonlight from the front-left so the facades read */}
      <directionalLight
        position={[-26, 34, 30]}
        color="#c3ceff"
        intensity={1.7}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-near={10}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      {/* rim: from the moon behind */}
      <directionalLight position={MOON_POSITION} color="#9fb2ff" intensity={0.9} />
      {/* warm spill from the Great Hall doors */}
      <pointLight position={[0, 1.4, 6.6]} color="#ffb35c" intensity={9} distance={9} decay={2} />
      <pointLight position={[0, 6, -2.5]} color="#ffbf73" intensity={6} distance={10} decay={2} />
    </>
  );
}
