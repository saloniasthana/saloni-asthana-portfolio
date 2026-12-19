import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  type InstancedMesh,
  type Mesh,
} from 'three';
import { mulberry32 } from '../lib/random';
import { FALL_ANGLES, ISLAND_RADIUS } from './Island';
import { makeCloudMaterial, TIME } from './shaders';

/** Drives the shared TIME uniform for every animated shader. */
export function ShaderClock() {
  useFrame((state) => {
    TIME.value = state.clock.elapsedTime;
  });
  return null;
}

interface CloudSpec {
  pos: [number, number, number];
  size: number;
}

function CloudLayer({ clouds, material }: { clouds: CloudSpec[]; material: ShaderMaterial }) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new PlaneGeometry(1, 1);
    const rnd = mulberry32(clouds.length * 13);
    g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from(clouds, () => rnd()), 1));
    return g;
  }, [clouds]);
  useLayoutEffect(() => {
    const m = new Matrix4();
    clouds.forEach((c, i) => {
      m.makeScale(c.size, c.size, c.size).setPosition(...c.pos);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [clouds]);
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, clouds.length]}
      frustumCulled={false}
      raycast={() => null}
    />
  );
}

/**
 * A sea of moonlit clouds beneath the island, drifting wisps around it,
 * and mist where the waterfalls vanish.
 */
export function Clouds({ count = 1 }: { count?: number }) {
  const sea = useMemo<CloudSpec[]>(() => {
    const rnd = mulberry32(11);
    return Array.from({ length: Math.round(90 * count) }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 6 + Math.sqrt(rnd()) * 70;
      return {
        pos: [Math.sin(a) * r, -15 - rnd() * 5 + r * 0.04, Math.cos(a) * r],
        size: 16 + rnd() * 18,
      };
    });
  }, [count]);

  const wisps = useMemo<CloudSpec[]>(() => {
    const rnd = mulberry32(23);
    const list: CloudSpec[] = Array.from({ length: Math.round(26 * count) }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 17 + rnd() * 26;
      return { pos: [Math.sin(a) * r, -5 + rnd() * 9, Math.cos(a) * r], size: 6 + rnd() * 9 };
    });
    // mist where each waterfall disappears into the cloud sea
    for (const a of FALL_ANGLES) {
      for (let k = 0; k < 3; k++) {
        const r = ISLAND_RADIUS + 2.2 + k * 0.8;
        list.push({ pos: [Math.sin(a) * r, -13 + k * 0.7, Math.cos(a) * r], size: 5 + k * 1.5 });
      }
    }
    return list;
  }, [count]);

  const seaMat = useMemo(
    () => makeCloudMaterial({ shadow: '#1a1640', light: '#5d5a9e', opacity: 0.9 }),
    [],
  );
  const wispMat = useMemo(
    () => makeCloudMaterial({ shadow: '#2a2a5e', light: '#9aa6e8', opacity: 0.45 }),
    [],
  );

  return (
    <>
      <CloudLayer clouds={sea} material={seaMat} />
      <CloudLayer clouds={wisps} material={wispMat} />
    </>
  );
}

/** Golden fireflies over the meadow and cool motes of magic higher up. */
export function Fireflies({ count = 1 }: { count?: number }) {
  const gold = useMemo(() => new Color('#ffd27a').multiplyScalar(3), []);
  const blue = useMemo(() => new Color('#8fc9ff').multiplyScalar(2.2), []);
  return (
    <>
      <Sparkles
        count={Math.round(110 * count)}
        scale={[22, 3.5, 22]}
        position={[0, 1.6, 0]}
        size={3.2}
        speed={0.35}
        opacity={0.9}
        color={gold}
        noise={1.2}
      />
      <Sparkles
        count={Math.round(70 * count)}
        scale={[34, 14, 34]}
        position={[0, 6, 0]}
        size={2.2}
        speed={0.2}
        opacity={0.6}
        color={blue}
      />
    </>
  );
}

const starVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const starFragment = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float head = pow(vUv.x, 6.0);
    float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float a = pow(vUv.x, 2.2) * core * uAlpha;
    gl_FragColor = vec4(vec3(1.6, 1.7, 2.0) * (0.6 + head), a);
  }
`;

/** Every so often a shooting star streaks across the sky. */
export function ShootingStar() {
  const ref = useRef<Mesh>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: starVertex,
        fragmentShader: starFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uAlpha: { value: 0 } },
      }),
    [],
  );
  const state = useRef({ next: 6, t: -1, from: [0, 0, 0], dir: [0, 0, 0] });
  const rnd = useMemo(() => mulberry32(77), []);

  useFrame((s, dt) => {
    const m = ref.current;
    if (!m) return;
    const st = state.current;
    const now = s.clock.elapsedTime;
    if (st.t < 0 && now > st.next) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2;
      st.from = [Math.sin(a) * 110, 40 + rnd() * 35, Math.cos(a) * 110 - 20];
      const ang = -0.35 - rnd() * 0.4;
      st.dir = [Math.cos(ang) * (rnd() > 0.5 ? 1 : -1), Math.sin(ang), 0];
      st.t = 0;
      m.visible = true;
    }
    if (st.t >= 0) {
      st.t += dt;
      const k = st.t / 0.9;
      const travel = k * 55;
      m.position.set(st.from[0] + st.dir[0] * travel, st.from[1] + st.dir[1] * travel, st.from[2]);
      m.lookAt(s.camera.position);
      m.rotateZ(Math.atan2(st.dir[1], st.dir[0]));
      mat.uniforms.uAlpha.value = Math.sin(Math.min(1, k) * Math.PI);
      if (k >= 1) {
        st.t = -1;
        st.next = now + 7 + rnd() * 9;
        m.visible = false;
      }
    }
  });

  return (
    <mesh ref={ref} material={mat} visible={false} frustumCulled={false}>
      <planeGeometry args={[14, 0.25]} />
    </mesh>
  );
}
