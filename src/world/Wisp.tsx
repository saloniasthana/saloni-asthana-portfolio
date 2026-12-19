import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshBasicMaterial,
  type PerspectiveCamera,
  ShaderMaterial, Vector3, type Group, type PointLight } from 'three';
import { useWorld } from '../store/useWorld';
import { placeById } from '../data/places';
import { PLACE_COLOR, placeFront } from './placeFx';

const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float d = distance(vUv, vec2(0.5));
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 3.0);
    gl_FragColor = vec4(uColor * a, a);
  }
`;

const GOLD = new Color('#ffd9a0');

/* The trail: a ribbon of fading sparkle dots sampled by time, so it looks the same at any frame rate. */
const TRAIL = 36;
const TRAIL_STEP = 0.022; // seconds between samples

const trailVertex = /* glsl */ `
  uniform float uPixel;
  attribute float aK;
  varying float vK;
  void main() {
    vK = aK;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = mix(0.16, 0.02, aK) * uPixel / -mv.z;
  }
`;
const trailFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vK;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * pow(1.0 - vK, 1.6);
    gl_FragColor = vec4(uColor * (0.6 + a), a);
  }
`;

/**
 * The wisp: a small spirit of light that guides visitors. It drifts around the
 * academy; when a place is chosen it races ahead of the camera, waits beside
 * the building, and takes on that place's color.
 */
export function Wisp() {
  const group = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const pos = useRef(new Vector3(0, 9, 10));
  const goal = useMemo(() => new Vector3(), []);
  const color = useMemo(() => GOLD.clone(), []);
  const target = useMemo(() => new Color(), []);
  const coreMat = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const trail = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(TRAIL * 3), 3));
    g.setAttribute('aK', new BufferAttribute(Float32Array.from({ length: TRAIL }, (_, i) => i / (TRAIL - 1)), 1));
    return g;
  }, []);
  const trailMat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: trailVertex,
        fragmentShader: trailFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color() }, uPixel: { value: 1000 } },
      }),
    [],
  );
  const lastSample = useRef(0);
  const primed = useRef(false);

  const halo = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: haloVertex,
        fragmentShader: haloFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color() } },
      }),
    [],
  );

  useFrame((s, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.1);
    const t = s.clock.elapsedTime;
    const place = useWorld.getState().route.place;

    if (place) {
      placeFront(placeById[place], placeById[place].ring.z + 0.4, 2.4, goal);
      goal.x += Math.sin(t * 1.1) * 0.35;
      goal.y += Math.sin(t * 1.7) * 0.2;
      goal.z += Math.cos(t * 0.9) * 0.35;
      target.set(PLACE_COLOR[place]);
    } else {
      const a = t * 0.2;
      goal.set(Math.sin(a) * 9.5, 5.8 + Math.sin(t * 0.6) * 0.9, Math.cos(a) * 9.5);
      target.copy(GOLD);
    }

    // rise while travelling far, so it arcs over the towers instead of through them
    const far = pos.current.distanceTo(goal);
    goal.y += Math.min(far * 0.35, 5);
    pos.current.lerp(goal, 1 - Math.exp(-dt * (place ? 2.8 : 1.4)));
    g.position.copy(pos.current);

    // shift the trail one slot per time step and write the newest point at the head
    const arr = trail.getAttribute('position') as BufferAttribute;
    const a = arr.array as Float32Array;
    if (!primed.current) {
      for (let i = 0; i < TRAIL; i++) a.set([pos.current.x, pos.current.y, pos.current.z], i * 3);
      primed.current = true;
    }
    const steps = Math.min(TRAIL, Math.floor((t - lastSample.current) / TRAIL_STEP));
    if (steps > 0) {
      // fill skipped samples along the path from the old head, so slow frames leave no gaps
      const px = a[0], py = a[1], pz = a[2];
      for (let j = 1; j <= steps; j++) {
        a.copyWithin(3, 0, (TRAIL - 1) * 3);
        const k = j / steps;
        a[0] = px + (pos.current.x - px) * k;
        a[1] = py + (pos.current.y - py) * k;
        a[2] = pz + (pos.current.z - pz) * k;
      }
      lastSample.current += steps * TRAIL_STEP;
      if (t - lastSample.current > TRAIL_STEP) lastSample.current = t;
    }
    a[0] = pos.current.x;
    a[1] = pos.current.y;
    a[2] = pos.current.z;
    arr.needsUpdate = true;
    const fov = ((s.camera as PerspectiveCamera).fov * Math.PI) / 180;
    trailMat.uniforms.uPixel.value = (s.size.height * s.viewport.dpr * 0.5) / Math.tan(fov / 2);

    color.lerp(target, 1 - Math.exp(-dt * 2));
    halo.uniforms.uColor.value.copy(color).multiplyScalar(1.6);
    trailMat.uniforms.uColor.value.copy(color).multiplyScalar(2.2);
    if (light.current) light.current.color.copy(color);
    coreMat.color.copy(color).lerp(GOLD, 0.4).multiplyScalar(4);
    const pulse = 1 + Math.sin(t * 3.1) * 0.12;
    g.scale.setScalar(pulse);
  });

  return (
    <>
      <points geometry={trail} material={trailMat} frustumCulled={false} raycast={() => null} />
      <group ref={group}>
        <mesh material={coreMat} raycast={() => null}>
          <sphereGeometry args={[0.08, 12, 8]} />
        </mesh>
        <Billboard>
          <mesh material={halo} raycast={() => null}>
            <planeGeometry args={[1.4, 1.4]} />
          </mesh>
        </Billboard>
        <pointLight ref={light} intensity={5} distance={6} decay={2} />
      </group>
    </>
  );
}
