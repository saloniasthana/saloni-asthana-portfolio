import { useMemo, useRef, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Instance, Instances } from '@react-three/drei';
import type { Group } from 'three';
import { G, M } from './materials';
import { DYNAMIC, Merge } from './Merge';
import { Crystal, Flag, Hall, Tower, Wall, useGableGeometry } from './kit';
import { disciplines } from '../data/disciplines';
import type { PlaceId } from '../types/content';

/*
 * One landmark per place. Local space: the front of each building faces +z,
 * and Places.tsx turns every building to face outward, toward the visitor's camera.
 */

function GreatHall() {
  return (
    <group>
      <Hall width={3.4} height={2.6} depth={5} roofHeight={1.8} windowsPerSide={4} roseWindow />
      <Tower
        position={[-2.05, 0, 2.15]}
        radius={0.62}
        height={3.9}
        roof={M.roofBlue}
        seed={3}
        flag="#3DDC97"
      />
      <Tower
        position={[2.05, 0, 2.15]}
        radius={0.62}
        height={3.9}
        roof={M.roofBlue}
        seed={4}
        flag="#FF7EB6"
      />
      <Tower
        position={[0, 0, -2.6]}
        radius={0.75}
        height={5.2}
        roof={M.roof}
        seed={5}
        windowRows={3}
      />
    </group>
  );
}

function CrystalChamber() {
  const ring = disciplines.map((d, i) => {
    const a = (i / disciplines.length) * Math.PI * 2;
    return { color: d.color, pos: [Math.sin(a) * 1.05, 0.65, Math.cos(a) * 1.05] as const, a };
  });
  return (
    <group>
      <mesh material={M.stoneDark} position={[0, 0.17, 0]}>
        <cylinderGeometry args={[2.15, 2.3, 0.34, 16]} />
      </mesh>
      <mesh material={M.stone} position={[0, 0.48, 0]}>
        <cylinderGeometry args={[1.6, 1.7, 0.3, 16]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return (
          <mesh
            key={i}
            material={M.stoneLight}
            position={[Math.sin(a) * 1.9, 1.15, Math.cos(a) * 1.9]}
          >
            <cylinderGeometry args={[0.11, 0.14, 1.6, 7]} />
          </mesh>
        );
      })}
      <mesh material={M.trim} position={[0, 1.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.9, 0.045, 5, 40]} />
      </mesh>
      {ring.map((c, i) => (
        <Crystal
          key={i}
          color={c.color}
          height={0.95 + (i % 2) * 0.25}
          position={[c.pos[0], c.pos[1], c.pos[2]]}
          tilt={[Math.cos(c.a) * 0.22, -Math.sin(c.a) * 0.22]}
        />
      ))}
      <Float speed={1.4} floatIntensity={0.6} rotationIntensity={0}>
        <Crystal color="#bfe6ff" height={2.1} position={[0, 0.75, 0]} spin={0.35} />
      </Float>
    </group>
  );
}

function Staircase() {
  const spiral = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const a = i * 0.34;
        return {
          pos: [Math.sin(a) * 1.72, 0.1 + i * 0.152, Math.cos(a) * 1.72] as [
            number,
            number,
            number,
          ],
          rotY: a,
        };
      }),
    [],
  );
  const flight = (n: number) =>
    Array.from({ length: n }, (_, k) => <Instance key={k} position={[0, k * 0.2, -k * 0.36]} />);
  return (
    <group>
      <Tower
        radius={1.1}
        height={7.4}
        roofHeight={3.2}
        roof={M.roof}
        windowRows={3}
        seed={21}
        flag="#FFC44D"
      />
      <Instances geometry={G.step} material={M.stoneLight} limit={64}>
        {spiral.map((s, i) => (
          <Instance key={i} position={s.pos} rotation={[0, s.rotY, 0]} />
        ))}
        {/* two detached flights drifting in mid-air: the stairs that move */}
        <Float speed={0.9} floatIntensity={1.2} rotationIntensity={0.25}>
          <group position={[2.9, 3.6, 1.4]} rotation={[0, 0.9, 0]}>
            {flight(6)}
          </group>
        </Float>
        <Float speed={0.7} floatIntensity={1.4} rotationIntensity={0.3}>
          <group position={[-2.8, 5.6, -0.4]} rotation={[0, -1.2, 0]}>
            {flight(5)}
          </group>
        </Float>
      </Instances>
    </group>
  );
}

const BOOK_COLORS = ['#7a2e3a', '#2e4a7a', '#2f6a4f', '#6a4a8c', '#8c6a2e', '#3a5d7a'];

function Archives() {
  const books = useRef<Group>(null);
  useFrame((state, dt) => {
    if (!books.current) return;
    books.current.rotation.y += dt * 0.18;
    books.current.position.y = 3.4 + Math.sin(state.clock.elapsedTime * 0.8) * 0.12;
  });
  return (
    <group>
      <Tower
        radius={1.9}
        height={4.4}
        sides={12}
        roof="none"
        windowRows={2}
        seed={31}
        litChance={0.7}
      />
      <mesh material={M.roofBlue} position={[0, 4.5, 0]}>
        <sphereGeometry args={[1.78, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Tower
        position={[0, 6.05, 0]}
        radius={0.34}
        height={0.7}
        roofHeight={1.1}
        sides={6}
        windowRows={1}
        seed={32}
        litChance={1}
        flag="#E8CF8E"
      />
      <Tower
        position={[1.7, 0, -1.6]}
        radius={0.6}
        height={5.6}
        roof={M.roof}
        seed={33}
        windowRows={3}
        flag="#5BB8FF"
      />
      <group ref={books} position={[0, 3.4, 0]} userData={DYNAMIC}>
        {BOOK_COLORS.map((c, i) => {
          const a = (i / BOOK_COLORS.length) * Math.PI * 2;
          return (
            <group
              key={i}
              position={[Math.sin(a) * 3.1, (i % 2) * 0.5, Math.cos(a) * 3.1]}
              rotation={[0.2, a + Math.PI / 2, 0.15]}
            >
              <mesh>
                <boxGeometry args={[0.5, 0.68, 0.14]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} flatShading />
              </mesh>
              <mesh position={[0.02, 0, 0]}>
                <boxGeometry args={[0.46, 0.62, 0.16]} />
                <meshStandardMaterial color="#e9dcb8" emissive="#e9dcb8" emissiveIntensity={0.2} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function AchievementsHall() {
  const pediment = useGableGeometry(3.3, 0.8, 2.7);
  const cols = [-1.15, -0.38, 0.38, 1.15];
  return (
    <group>
      <mesh material={M.stoneDark} position={[0, 0.15, 0]}>
        <boxGeometry args={[3.4, 0.3, 2.8]} />
      </mesh>
      <mesh material={M.stone} position={[0, 0.42, 0]}>
        <boxGeometry args={[3.0, 0.25, 2.4]} />
      </mesh>
      {cols.flatMap((x) =>
        [0.95, -0.95].map((z) => (
          <mesh key={`${x}${z}`} material={M.stoneLight} position={[x, 1.5, z]}>
            <cylinderGeometry args={[0.12, 0.14, 1.9, 8]} />
          </mesh>
        )),
      )}
      <mesh material={M.stoneDark} position={[0, 2.57, 0]}>
        <boxGeometry args={[3.1, 0.24, 2.5]} />
      </mesh>
      <mesh material={M.roof} geometry={pediment} position={[0, 2.69, 0]} />
      <Float speed={1.6} floatIntensity={0.5} rotationIntensity={0.4}>
        <group position={[0, 1.55, 0]}>
          <mesh material={M.goldGlow}>
            <icosahedronGeometry args={[0.3, 1]} />
          </mesh>
          <mesh material={M.trim} rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[0.5, 0.035, 6, 32]} />
          </mesh>
        </group>
      </Float>
    </group>
  );
}

function OwlTower() {
  const head = useRef<Group>(null);
  useFrame((state) => {
    if (!head.current) return;
    const t = state.clock.elapsedTime;
    // the owl looks around now and then
    head.current.rotation.y = Math.sin(t * 0.45) * 0.9 * Math.max(0, Math.sin(t * 0.21));
  });
  return (
    <group>
      <Tower radius={0.8} height={7.6} roof="none" windowRows={3} seed={41} />
      {[
        [0.55, 0.55],
        [-0.55, 0.55],
        [0.55, -0.55],
        [-0.55, -0.55],
      ].map(([x, z], i) => (
        <mesh key={i} material={M.stoneLight} position={[x, 8.4, z]}>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
        </mesh>
      ))}
      <mesh material={M.roofBlue} position={[0, 9.85, 0]}>
        <coneGeometry args={[1.08, 1.8, 8]} />
      </mesh>
      <mesh material={M.trim} position={[0, 10.85, 0]}>
        <octahedronGeometry args={[0.1, 0]} />
      </mesh>
      <Flag color="#A47CFF" position={[0, 10.7, 0]} />
      <mesh material={M.warmGlow} position={[0, 8.3, 0]}>
        <icosahedronGeometry args={[0.17, 1]} />
      </mesh>
      <pointLight position={[0, 8.3, 0]} color="#ffb35c" intensity={3} distance={4} decay={2} />
      {/* the post owl, perched on the ledge */}
      <group position={[0, 7.86, 0.62]}>
        <mesh material={M.owl} position={[0, 0.25, 0]} scale={[1, 1.25, 0.9]}>
          <icosahedronGeometry args={[0.2, 1]} />
        </mesh>
        <group ref={head} position={[0, 0.55, 0]} userData={DYNAMIC}>
          <mesh material={M.owl}>
            <icosahedronGeometry args={[0.15, 1]} />
          </mesh>
          <mesh material={M.eye} position={[-0.06, 0.02, 0.12]}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
          <mesh material={M.eye} position={[0.06, 0.02, 0.12]}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
          <mesh material={M.owl} position={[-0.08, 0.15, 0]}>
            <coneGeometry args={[0.04, 0.1, 4]} />
          </mesh>
          <mesh material={M.owl} position={[0.08, 0.15, 0]}>
            <coneGeometry args={[0.04, 0.1, 4]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export const BUILDINGS: Record<PlaceId, () => ReactElement> = {
  hall: GreatHall,
  crystals: CrystalChamber,
  stairs: Staircase,
  archives: Archives,
  achievements: AchievementsHall,
  owl: OwlTower,
};

/** The central keep: decorative heart of the academy, not a place to visit. */
export function Keep() {
  return (
    <group position={[0, 0, -3.3]}>
      <Merge>
        <Wall from={[-2.6, 0.6]} to={[2.7, 0.4]} height={2.4} />
        <Tower
          radius={1.6}
          height={8.2}
          roofHeight={4.8}
          sides={10}
          windowRows={3}
          seed={11}
          flag="#E8CF8E"
        />
        <Tower
          position={[-2.6, 0, 0.6]}
          radius={0.9}
          height={5.6}
          roof={M.roofBlue}
          seed={12}
          flag="#A47CFF"
        />
        <Tower
          position={[2.7, 0, 0.4]}
          radius={1}
          height={6.3}
          roof={M.roofBlue}
          seed={13}
          flag="#5BB8FF"
        />
        <Tower
          position={[0.9, 0, -2.3]}
          radius={0.8}
          height={7}
          roof={M.roof}
          seed={14}
          windowRows={3}
        />
        <mesh material={M.warmGlow} position={[0, 0.7, 1.66]}>
          <boxGeometry args={[0.7, 1.3, 0.06]} />
        </mesh>
      </Merge>
    </group>
  );
}
