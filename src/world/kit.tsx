import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance } from '@react-three/drei';
import { ExtrudeGeometry, PlaneGeometry, Shape, type Group, type Material } from 'three';
import { M, WINDOW_COLORS } from './materials';
import { DYNAMIC } from './Merge';
import { mulberry32 } from '../lib/random';
import { Merlon } from './instances';
import { getFlagMaterial } from './shaders';
import type { Vec3 } from '../types/content';

/*
 * The building kit: small configurable parts that every structure is assembled from.
 * Windows are <Instance>s, so they must sit inside the <Instances> wrappers in Academy.
 */

interface TowerProps {
  position?: Vec3;
  radius?: number;
  height?: number;
  roofHeight?: number;
  roof?: Material | 'none';
  sides?: number;
  windowRows?: number;
  seed?: number;
  litChance?: number;
  /** pennant colour flying from the spire tip */
  flag?: string;
}

const FLAG_GEO = (() => {
  // a pennant: 0.7 long, tapering from the pole to a point
  const g = new PlaneGeometry(0.7, 0.3, 10, 1);
  g.translate(0.35, 0, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, pos.getY(i) * (1 - (x / 0.7) * 0.92));
  }
  return g;
})();

/** A pennant on a thin pole, waving in the shader. */
export function Flag({ position = [0, 0, 0], color }: { position?: Vec3; color: string }) {
  return (
    <group position={position}>
      <mesh material={M.iron} position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.9, 4]} />
      </mesh>
      <mesh geometry={FLAG_GEO} material={getFlagMaterial(color)} position={[0, 0.74, 0]} />
    </group>
  );
}

export function Tower({
  position = [0, 0, 0],
  radius = 1,
  height = 5,
  roofHeight,
  roof = M.roof,
  sides = 8,
  windowRows = 2,
  seed = 1,
  litChance = 0.6,
  flag,
}: TowerProps) {
  const rh = roofHeight ?? radius * 2.9;
  const windows = useMemo(() => {
    const rnd = mulberry32(seed);
    const list: { pos: Vec3; rotY: number; color: string }[] = [];
    const rBottom = radius * 1.08;
    for (let r = 0; r < windowRows; r++) {
      const y = height * (windowRows === 1 ? 0.62 : 0.3 + (0.55 * r) / (windowRows - 1));
      const rAtY = rBottom + (radius - rBottom) * (y / height);
      const apothem = rAtY * Math.cos(Math.PI / sides) + 0.02;
      for (let i = 0; i < sides; i++) {
        if (rnd() > litChance) continue;
        const a = ((i + 0.5) / sides) * Math.PI * 2;
        list.push({
          pos: [Math.sin(a) * apothem, y, Math.cos(a) * apothem],
          rotY: a,
          color: WINDOW_COLORS[Math.floor(rnd() * WINDOW_COLORS.length)],
        });
      }
    }
    return list;
  }, [radius, height, sides, windowRows, seed, litChance]);

  // battlements: a ring of merlons around the parapet
  const merlons = useMemo(() => {
    const n = Math.max(8, Math.round(radius * 9));
    const r = radius * 1.12;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return { pos: [Math.sin(a) * r, height + 0.38, Math.cos(a) * r] as Vec3, rotY: a };
    });
  }, [radius, height]);

  const tipY = height + 0.25 + rh;

  return (
    <group position={position}>
      <mesh material={M.stone} position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius * 1.08, height, sides]} />
      </mesh>
      {/* corbelled parapet ring */}
      <mesh material={M.stoneDark} position={[0, height + 0.12, 0]}>
        <cylinderGeometry args={[radius * 1.2, radius * 1.02, 0.26, sides]} />
      </mesh>
      {merlons.map((m, i) => (
        <Merlon
          key={i}
          position={m.pos}
          rotation={[0, m.rotY, 0]}
          scale={Math.min(1.2, 0.7 + radius * 0.25)}
        />
      ))}
      {roof !== 'none' && (
        <>
          {/* the spire sits back from the battlements on a short drum */}
          <mesh material={M.stone} position={[0, height + 0.4, 0]}>
            <cylinderGeometry args={[radius * 0.9, radius * 0.9, 0.3, sides]} />
          </mesh>
          <mesh material={roof} position={[0, height + 0.55 + rh / 2, 0]}>
            <coneGeometry args={[radius * 1.02, rh, sides]} />
          </mesh>
          <mesh material={M.trim} position={[0, tipY + 0.4, 0]}>
            <octahedronGeometry args={[Math.max(0.07, radius * 0.08), 0]} />
          </mesh>
          {flag && <Flag color={flag} position={[0, tipY + 0.3, 0]} />}
        </>
      )}
      {windows.map((w, i) => (
        <Instance key={i} position={w.pos} rotation={[0, w.rotY, 0]} color={w.color} />
      ))}
    </group>
  );
}

/** Triangular-prism roof, extruded along z. */
export function useGableGeometry(width: number, height: number, depth: number) {
  return useMemo(() => {
    const s = new Shape();
    s.moveTo(-width / 2, 0);
    s.lineTo(width / 2, 0);
    s.lineTo(0, height);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return g;
  }, [width, height, depth]);
}

interface HallProps {
  position?: Vec3;
  rotation?: Vec3;
  width?: number;
  height?: number;
  depth?: number;
  roofHeight?: number;
  roof?: Material;
  windowsPerSide?: number;
  door?: boolean;
  roseWindow?: boolean;
}

/** A long hall: box body, gable roof, tall windows down both sides, glowing door at +z. */
export function Hall({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 3,
  height = 2.4,
  depth = 5,
  roofHeight = 1.5,
  roof = M.roof,
  windowsPerSide = 4,
  door = true,
  roseWindow = false,
}: HallProps) {
  const gable = useGableGeometry(width + 0.35, roofHeight, depth + 0.3);
  const facade = useGableGeometry(width, roofHeight * 0.92, 0.1);
  const windows = useMemo(() => {
    const list: { pos: Vec3; rotY: number }[] = [];
    for (let i = 0; i < windowsPerSide; i++) {
      const z = -depth / 2 + ((i + 0.5) / windowsPerSide) * depth;
      list.push({ pos: [width / 2 + 0.03, height * 0.55, z], rotY: Math.PI / 2 });
      list.push({ pos: [-width / 2 - 0.03, height * 0.55, z], rotY: -Math.PI / 2 });
    }
    return list;
  }, [width, height, depth, windowsPerSide]);

  return (
    <group position={position} rotation={rotation}>
      <mesh material={M.stone} position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
      </mesh>
      <mesh material={M.stoneDark} position={[0, height + 0.08, 0]}>
        <boxGeometry args={[width + 0.25, 0.16, depth + 0.2]} />
      </mesh>
      <mesh material={roof} geometry={gable} position={[0, height + 0.16, 0]} />
      <mesh
        material={M.stoneLight}
        geometry={facade}
        position={[0, height + 0.16, depth / 2 + 0.1]}
      />
      {door && (
        <>
          <mesh material={M.warmGlow} position={[0, 0.72, depth / 2 + 0.03]}>
            <boxGeometry args={[0.8, 1.44, 0.05]} />
          </mesh>
          {/* arched top of the door: half-disc standing in the facade plane */}
          <mesh
            material={M.warmGlow}
            position={[0, 1.44, depth / 2 + 0.03]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.4, 0.4, 0.05, 12, 1, false, Math.PI / 2, Math.PI]} />
          </mesh>
          <mesh material={M.stoneDark} position={[0, 0.06, depth / 2 + 0.5]}>
            <boxGeometry args={[1.4, 0.12, 0.9]} />
          </mesh>
        </>
      )}
      {roseWindow && (
        <mesh
          material={M.goldGlow}
          position={[0, height + roofHeight * 0.38, depth / 2 + 0.17]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.3, 0.3, 0.05, 10]} />
        </mesh>
      )}
      {windows.map((w, i) => (
        <Instance
          key={i}
          position={w.pos}
          rotation={[0, w.rotY, 0]}
          scale={[1.2, 2.1, 1]}
          color="#ffcf86"
        />
      ))}
    </group>
  );
}

interface WallProps {
  from: [number, number];
  to: [number, number];
  height?: number;
  thickness?: number;
}

/** A straight curtain wall between two points on the ground (x, z). */
export function Wall({ from, to, height = 1.8, thickness = 0.45 }: WallProps) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const rotY = Math.atan2(dx, dz);
  return (
    <group position={[(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2]} rotation={[0, rotY, 0]}>
      <mesh material={M.stone} position={[0, height / 2, 0]}>
        <boxGeometry args={[thickness, height, len]} />
      </mesh>
      <mesh material={M.stoneDark} position={[0, height + 0.1, 0]}>
        <boxGeometry args={[thickness + 0.14, 0.2, len]} />
      </mesh>
    </group>
  );
}

interface CrystalProps {
  position?: Vec3;
  color: string;
  height?: number;
  tilt?: [number, number];
  spin?: number;
}

/** Glowing low-poly crystal. Sprint 3 swaps the material for the fresnel crystal shader. */
export function Crystal({
  position = [0, 0, 0],
  color,
  height = 1.2,
  tilt = [0, 0],
  spin = 0,
}: CrystalProps) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ref.current && spin) ref.current.rotation.y += dt * spin;
  });
  return (
    <group position={position} rotation={[tilt[0], 0, tilt[1]]}>
      <group ref={ref} userData={spin ? DYNAMIC : undefined}>
        <mesh position={[0, height / 2, 0]} scale={[height * 0.32, height / 2, height * 0.32]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={2.2}
            flatShading
            roughness={0.25}
            metalness={0.1}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
