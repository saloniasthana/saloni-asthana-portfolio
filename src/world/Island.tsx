import { useMemo } from 'react';
import { Float, Instance, Instances } from '@react-three/drei';
import {
  BufferAttribute,
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  RingGeometry,
  type BufferGeometry,
} from 'three';
import { G, M } from './materials';
import { Merge } from './Merge';
import { Lamp, LampInstances, LampPost, LampPostInstances } from './instances';
import { Crystal } from './kit';
import { hash3, mulberry32 } from '../lib/random';
import { places } from '../data/places';
import { disciplines } from '../data/disciplines';

export const ISLAND_RADIUS = 11.6;

const ROCK_GEO = new DodecahedronGeometry(1, 0);
const PINE_GEO = new ConeGeometry(0.55, 1.3, 6);

/** Push every vertex in or out by a noise value tied to its position (shared vertices move together). */
function roughen(geo: BufferGeometry, amount: number, keepAboveY: number) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y >= keepAboveY) continue;
    const k = Math.round(x * 100) / 100;
    const l = Math.round(y * 100) / 100;
    const m = Math.round(z * 100) / 100;
    const n = hash3(k, l, m) - 0.5;
    const n2 = hash3(m, k, l) - 0.5;
    const r = Math.hypot(x, z);
    const s = r > 0.001 ? 1 + (n * amount) / Math.max(r, 1) : 1;
    pos.setXYZ(i, x * s, y + n2 * amount * 0.6, z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

function Underside() {
  const geo = useMemo(() => {
    const g = new ConeGeometry(ISLAND_RADIUS - 0.2, 12, 30, 7);
    g.rotateX(Math.PI); // point downwards
    return roughen(g, 1.6, 5.9);
  }, []);
  const hanging = useMemo(() => {
    const rnd = mulberry32(42);
    return Array.from({ length: 16 }, () => {
      const a = rnd() * Math.PI * 2;
      // sit each rock on the cone's surface so it pokes out of the underside
      const f = 0.08 + rnd() * 0.62;
      const r = (ISLAND_RADIUS - 0.2) * (1 - f) * 0.97;
      return {
        pos: [Math.sin(a) * r, -0.75 - 12 * f, Math.cos(a) * r] as [number, number, number],
        s: 0.5 + rnd() * 1.1,
        rot: rnd() * Math.PI,
      };
    });
  }, []);
  return (
    <group>
      <mesh geometry={geo} material={M.rock} position={[0, -6.75, 0]} />
      <Instances geometry={ROCK_GEO} material={M.rockDark} limit={hanging.length}>
        {hanging.map((h, i) => (
          <Instance
            key={i}
            position={h.pos}
            scale={[h.s, h.s * 1.6, h.s]}
            rotation={[0, h.rot, 0]}
          />
        ))}
      </Instances>
    </group>
  );
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/** Angles (radians, around the island) where streams run off the edge as waterfalls. */
export const FALL_ANGLES = [93, -96, -158].map((d) => (d * Math.PI) / 180);
export const STREAM_START = 5.4;

const streamSegments = FALL_ANGLES.map((a) => [
  Math.sin(a) * STREAM_START,
  Math.cos(a) * STREAM_START,
  Math.sin(a) * ISLAND_RADIUS,
  Math.cos(a) * ISLAND_RADIUS,
]);

/** Avoid trees on buildings and paths. */
const KEEP_OUT: [number, number, number][] = [
  [0, -3.3, 4.7], // the keep
  [0, 4.2, 3.6], // great hall
  [0, -0.9, 2.3], // courtyard
  ...places.map((p) => [p.anchor[0], p.anchor[2], 2.9] as [number, number, number]),
];

function Pines() {
  const trees = useMemo(() => {
    const rnd = mulberry32(7);
    const colors = ['#1f4d43', '#245a4c', '#1a4039', '#2a6150'];
    const list: { pos: [number, number, number]; s: number; color: string }[] = [];
    let guard = 0;
    while (list.length < 85 && guard++ < 4000) {
      const a = rnd() * Math.PI * 2;
      const r = 4.2 + Math.sqrt(rnd()) * 6.9;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (KEEP_OUT.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
      if (places.some((p) => distToSegment(x, z, 0, 0, p.anchor[0], p.anchor[2]) < 1.05)) continue;
      if (streamSegments.some(([ax, az, bx, bz]) => distToSegment(x, z, ax, az, bx, bz) < 0.8))
        continue;
      if (list.some((t) => Math.hypot(t.pos[0] - x, t.pos[2] - z) < 0.75)) continue;
      list.push({
        pos: [x, 0, z],
        s: 0.6 + rnd() * 0.75,
        color: colors[Math.floor(rnd() * colors.length)],
      });
    }
    return list;
  }, []);
  return (
    <Instances geometry={PINE_GEO} material={M.foliage} limit={trees.length * 2}>
      {trees.map((t, i) => (
        <group key={i} position={t.pos} scale={t.s}>
          <Instance position={[0, 0.65, 0]} color={t.color} />
          <Instance position={[0, 1.35, 0]} scale={0.75} color={t.color} />
        </group>
      ))}
    </Instances>
  );
}

function Paths() {
  return (
    <group position={[0, 0.03, 0]}>
      {places.map((p) => {
        const [x, , z] = p.anchor;
        const len = Math.hypot(x, z) - 1.2;
        const rot = Math.atan2(x, z);
        return (
          <mesh
            key={p.id}
            material={M.path}
            position={[(x / Math.hypot(x, z)) * (len / 2), 0, (z / Math.hypot(x, z)) * (len / 2)]}
            rotation={[0, rot, 0]}
          >
            <boxGeometry args={[0.85, 0.04, len]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Lantern posts lining every path; the lamps bloom into warm points of light. */
function Lanterns() {
  const lamps = useMemo(() => {
    const list: [number, number, number][] = [];
    for (const p of places) {
      const [x, , z] = p.anchor;
      const len = Math.hypot(x, z);
      const dx = x / len;
      const dz = z / len;
      let side = 1;
      for (let d = 2.8; d < len - 1.6; d += 1.55) {
        list.push([dx * d + dz * 0.68 * side, 0, dz * d - dx * 0.68 * side]);
        side *= -1;
      }
    }
    return list;
  }, []);
  return (
    <>
      <LampPostInstances geometry={G.lampPost} material={M.iron} limit={lamps.length}>
        {lamps.map((l, i) => (
          <LampPost key={i} position={[l[0], 0.57, l[2]]} />
        ))}
      </LampPostInstances>
      <LampInstances geometry={G.lamp} material={M.lamp} limit={lamps.length}>
        {lamps.map((l, i) => (
          <Lamp key={i} position={[l[0], 1.22, l[2]]} />
        ))}
      </LampInstances>
    </>
  );
}

/** The island's top: a disc whose vertices are tinted into patches of meadow. */
function Meadow() {
  const geo = useMemo(() => {
    const g = new RingGeometry(0.001, ISLAND_RADIUS, 80, 18);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const deep = new Color('#1f4a3f');
    const mid = new Color('#2d5f4f');
    const light = new Color('#3f7a5c');
    const moss = new Color('#4a6b45');
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z) / ISLAND_RADIUS;
      const n =
        0.5 +
        0.28 * Math.sin(x * 0.55 + z * 0.3) * Math.cos(z * 0.45 - x * 0.2) +
        0.22 * (hash3(Math.round(x * 2), 0, Math.round(z * 2)) - 0.5);
      c.copy(mid).lerp(n > 0.55 ? light : deep, Math.abs(n - 0.55) * 2.2);
      if (hash3(Math.round(x * 1.3), 1, Math.round(z * 1.3)) > 0.86) c.lerp(moss, 0.5);
      c.lerp(deep, Math.max(0, r - 0.82) * 3); // darker towards the rim
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(colors, 3));
    return g;
  }, []);
  return <mesh geometry={geo} material={M.meadow} />;
}

function RimRocks() {
  const rocks = useMemo(() => {
    const rnd = mulberry32(99);
    return Array.from({ length: 46 }, (_, i) => {
      const a = (i / 46) * Math.PI * 2 + rnd() * 0.1;
      const r = ISLAND_RADIUS - 0.25 - rnd() * 0.5;
      const s = 0.25 + rnd() * 0.45;
      return {
        pos: [Math.sin(a) * r, 0.05, Math.cos(a) * r] as [number, number, number],
        s,
        rot: rnd() * 3,
      };
    });
  }, []);
  return (
    <Instances geometry={ROCK_GEO} material={M.rock} limit={rocks.length}>
      {rocks.map((r, i) => (
        <Instance key={i} position={r.pos} scale={[r.s * 1.3, r.s, r.s]} rotation={[0, r.rot, 0]} />
      ))}
    </Instances>
  );
}

export function Island() {
  return (
    <Merge>
      <Meadow />
      {/* earthy edge below the grass */}
      <mesh material={M.earth} position={[0, -0.45, 0]}>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS - 0.25, 0.9, 80, 1, true]} />
      </mesh>
      {/* courtyard */}
      <mesh material={M.paving} position={[0, 0.02, -0.9]}>
        <cylinderGeometry args={[2.3, 2.3, 0.04, 24]} />
      </mesh>
      <Paths />
      <Lanterns />
      <RimRocks />
      <Pines />
      <Underside />
    </Merge>
  );
}

/** Small floating islets around the academy, each crowned with discipline-coloured crystals. */
export function Islets() {
  const islets = useMemo(() => {
    const rnd = mulberry32(2024);
    return Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.4 + rnd() * 0.5;
      const r = 16 + rnd() * 5;
      return {
        pos: [Math.sin(a) * r, -1.5 + rnd() * 6, Math.cos(a) * r] as [number, number, number],
        size: 0.8 + rnd() * 0.9,
        color: disciplines[i % disciplines.length].color,
        crystals: 2 + Math.floor(rnd() * 3),
        seed: rnd(),
      };
    });
  }, []);
  return (
    <>
      {islets.map((s, i) => (
        <Float key={i} speed={0.8 + s.seed} rotationIntensity={0.15} floatIntensity={0.9}>
          <Merge>
            <group position={s.pos} scale={s.size}>
              <mesh material={M.grassDark} position={[0, -0.15, 0]}>
                <cylinderGeometry args={[1.5, 1.4, 0.3, 9]} />
              </mesh>
              <mesh material={M.rock} position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[1.4, 2.6, 9]} />
              </mesh>
              {Array.from({ length: s.crystals }, (_, k) => {
                const a = (k / s.crystals) * Math.PI * 2 + s.seed * 6;
                return (
                  <Crystal
                    key={k}
                    color={s.color}
                    height={0.9 + ((k * 37) % 5) * 0.15}
                    position={[Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55]}
                    tilt={[Math.cos(a) * 0.25, -Math.sin(a) * 0.25]}
                  />
                );
              })}
            </group>
          </Merge>
        </Float>
      ))}
    </>
  );
}
