import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, type PerspectiveCamera, type Vector3 } from 'three';
import { TIME } from './shaders';

/**
 * One pooled particle system for every spell burst in the world. All particles
 * live in a single Points mesh; a burst just rewrites a run of free slots, so
 * nothing is allocated while the visitor plays and it costs one draw call.
 */
const SLOTS = 1600;

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixel;
  attribute vec3 aVel;
  attribute float aBorn;
  attribute float aLife;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float age = uTime - aBorn;
    float k = age / aLife;
    if (k < 0.0 || k > 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    // sparks slow down as they spread, then drift down
    vec3 p = position + aVel * age * (1.0 - 0.5 * k) - vec3(0.0, 0.7 * age * age, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixel * (1.0 - 0.6 * k) / -mv.z;
    vColor = aColor;
    vAlpha = 1.0 - k * k;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (0.5 + a * a * 1.5), a * vAlpha);
  }
`;

interface Pool {
  geo: BufferGeometry;
  next: number;
  enabled: boolean;
}

let pool: Pool | null = null;
const tmp = new Color();

function attr(name: string) {
  return pool!.geo.getAttribute(name) as BufferAttribute;
}

function emit(
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  life: number,
  size: number,
  color: Color,
) {
  const p = pool!;
  const i = p.next;
  p.next = (p.next + 1) % SLOTS;
  attr('position').setXYZ(i, x, y, z);
  attr('aVel').setXYZ(i, vx, vy, vz);
  attr('aBorn').setX(i, TIME.value);
  attr('aLife').setX(i, life);
  attr('aSize').setX(i, size);
  attr('aColor').setXYZ(i, color.r, color.g, color.b);
}

/**
 * A spell burst: sparks fountaining up plus an expanding ring of light on the ground.
 * `scale` shrinks it for small events such as a click.
 */
export function spellBurst(at: Vector3, color: string, scale = 1) {
  if (!pool || !pool.enabled) return;
  const base = tmp.set(color).multiplyScalar(2.6);
  const gold = new Color('#ffe2a0').multiplyScalar(2.2);
  const sparks = Math.round(70 * scale);
  for (let i = 0; i < sparks; i++) {
    const a = Math.random() * Math.PI * 2;
    const up = 0.35 + Math.random() * 0.9;
    const s = (1.2 + Math.random() * 2.2) * scale;
    emit(
      at.x,
      at.y,
      at.z,
      Math.cos(a) * s * (1 - up * 0.5),
      up * s * 1.3,
      Math.sin(a) * s * (1 - up * 0.5),
      0.8 + Math.random() * 0.9,
      (0.07 + Math.random() * 0.13) * Math.max(0.7, scale),
      Math.random() < 0.3 ? gold : base,
    );
  }
  const ring = Math.round(56 * scale);
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * Math.PI * 2;
    const s = 3.4 * scale;
    emit(at.x, at.y + 0.05, at.z, Math.cos(a) * s, 0.55, Math.sin(a) * s, 0.65, 0.11, base);
  }
  for (const name of ['position', 'aVel', 'aBorn', 'aLife', 'aSize', 'aColor']) attr(name).needsUpdate = true;
}

export function Bursts({ enabled }: { enabled: boolean }) {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const born = new Float32Array(SLOTS).fill(-1e4);
    g.setAttribute('position', new BufferAttribute(new Float32Array(SLOTS * 3), 3));
    g.setAttribute('aVel', new BufferAttribute(new Float32Array(SLOTS * 3), 3));
    g.setAttribute('aBorn', new BufferAttribute(born, 1));
    g.setAttribute('aLife', new BufferAttribute(new Float32Array(SLOTS).fill(1), 1));
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(SLOTS), 1));
    g.setAttribute('aColor', new BufferAttribute(new Float32Array(SLOTS * 3), 3));
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: TIME, uPixel: { value: 400 } },
      }),
    [],
  );

  useEffect(() => {
    pool = { geo, next: 0, enabled };
    return () => {
      pool = null;
    };
  }, [geo, enabled]);

  useFrame((s) => {
    // pixels per world unit at distance 1: sizes in the pool are in world units
    const fov = ((s.camera as PerspectiveCamera).fov * Math.PI) / 180;
    mat.uniforms.uPixel.value = (s.size.height * s.viewport.dpr * 0.5) / Math.tan(fov / 2);
  });

  return <points geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />;
}
