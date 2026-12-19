import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import {
  BackSide,
  Color,
  DodecahedronGeometry,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  type Group,
  type PointLight,
} from 'three';
import { achievements } from '../data';
import { navigate, useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spellBurst } from '../world/Bursts';
import { TROPHY, achievementIndex, caseAngle, casePosition } from './rooms';
import { flagstones, stoneWall, tiled } from './textures';
import { makeCrystalMaterial, makeVaultMaterial } from './roomShaders';

const { radius: R, wallHeight: WH, artefactY: AY } = TROPHY;

/** Each artefact's glow, by achievement id (any other id gets gold). */
const GLOW: Record<string, string> = {
  production: '#f2c66d',
  dsa: '#7fb8ff',
  leetcode: '#ff9a4a',
  genai: '#ff6fae',
  aws: '#6be0c9',
};
const glowOf = (id: string) => GLOW[id] ?? '#f2c66d';

function useTrophyMaterials() {
  return useMemo(
    () => ({
      wall: new MeshStandardMaterial({ map: tiled(stoneWall(), 16, 2.4), roughness: 0.95, side: BackSide }),
      floor: new MeshStandardMaterial({ map: tiled(flagstones(), 5, 5), roughness: 0.55, metalness: 0.1 }),
      stone: new MeshStandardMaterial({ color: '#4d4b70', roughness: 0.85 }),
      marble: new MeshStandardMaterial({ color: '#2a2740', roughness: 0.35, metalness: 0.2 }),
      gold: new MeshStandardMaterial({ color: '#c9a45c', metalness: 0.75, roughness: 0.3 }),
      glass: new MeshStandardMaterial({
        color: '#bcd4ff',
        transparent: true,
        opacity: 0.12,
        roughness: 0.05,
        metalness: 0.1,
        depthWrite: false,
      }),
      carpet: new MeshStandardMaterial({ color: '#5a1d2a', roughness: 0.95 }),
      vault: makeVaultMaterial([50, 20]),
    }),
    [],
  );
}
type Mats = ReturnType<typeof useTrophyMaterials>;

/* ───────────── the artefacts, built in code ───────────── */

const ORB = new IcosahedronGeometry(0.3, 2);
const STONE = new DodecahedronGeometry(0.3, 0);
const EMBER = new OctahedronGeometry(0.24, 0);
EMBER.scale(1, 1.7, 1);

function Artefact({ id, color, m }: { id: string; color: string; m: Mats }) {
  const glow = useMemo(() => makeCrystalMaterial(color), [color]);
  const bright = useMemo(() => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(2.2), toneMapped: false }), [color]);
  let body: ReactNode;
  switch (id) {
    case 'production': // a gilded key
      body = (
        <group rotation={[0, 0, Math.PI / 4]} scale={0.95}>
          <mesh material={m.gold} position={[0, 0.2, 0]}>
            <torusGeometry args={[0.15, 0.04, 8, 24]} />
          </mesh>
          <mesh material={bright} position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.06, 12, 8]} />
          </mesh>
          <mesh material={m.gold} position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.5, 8]} />
          </mesh>
          {[-0.28, -0.36].map((y) => (
            <mesh key={y} material={m.gold} position={[0.07, y, 0]}>
              <boxGeometry args={[0.12, 0.05, 0.04]} />
            </mesh>
          ))}
        </group>
      );
      break;
    case 'dsa': // an orb of many trials, ringed
      body = (
        <group>
          <mesh geometry={ORB} material={glow} />
          <mesh material={m.gold} rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[0.42, 0.015, 6, 48]} />
          </mesh>
        </group>
      );
      break;
    case 'leetcode': // an ember that never goes out
      body = (
        <group>
          <mesh geometry={EMBER} material={glow} />
          <mesh material={bright} scale={0.45}>
            <octahedronGeometry args={[0.24, 0]} />
          </mesh>
        </group>
      );
      break;
    case 'genai': // a medallion with an open eye
      body = (
        <group rotation={[0.15, 0, 0]}>
          <mesh material={m.gold} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.05, 32]} />
          </mesh>
          <mesh material={bright} position={[0, 0, 0.03]} scale={[1, 0.55, 0.3]}>
            <sphereGeometry args={[0.17, 20, 12]} />
          </mesh>
          <mesh material={m.marble} position={[0, 0, 0.07]}>
            <sphereGeometry args={[0.06, 12, 8]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0, 0.02]}>
            <torusGeometry args={[0.32, 0.03, 8, 40]} />
          </mesh>
        </group>
      );
      break;
    case 'aws': // a cloudstone
      body = <mesh geometry={STONE} material={glow} />;
      break;
    default:
      body = <mesh geometry={ORB} material={glow} scale={0.8} />;
  }
  return <>{body}</>;
}

/* ───────────── a glass case on its plinth ───────────── */

function TrophyCase({ index, m, selected, showLabel }: { index: number; m: Mats; selected: boolean; showLabel: boolean }) {
  const a = achievements[index];
  const color = glowOf(a.id);
  const reduced = useReducedMotion();
  const lid = useRef<Group>(null);
  const art = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const state = useRef({ lid: 0, lift: 0 });
  const [hover, setHover] = useState(false);
  const pos = useMemo(() => casePosition(index), [index]);
  const facing = -caseAngle(index);

  // chosen: the lid rises, the artefact lifts out and glows
  useEffect(() => {
    const st = state.current;
    const d = reduced ? 0 : 1;
    const tl = gsap.timeline();
    if (selected) {
      tl.to(st, { lid: 1, duration: 0.8 * d, ease: 'power2.out' }, 0);
      tl.to(st, { lift: 1, duration: 1.0 * d, ease: 'back.out(1.6)' }, 0.35 * d);
      if (!reduced) tl.add(() => spellBurst(casePosition(index, AY + 0.6), color, 0.7), 0.7);
    } else {
      tl.to(st, { lift: 0, duration: 0.6 * d, ease: 'power2.inOut' }, 0);
      tl.to(st, { lid: 0, duration: 0.6 * d, ease: 'power2.inOut' }, 0.4 * d);
    }
    return () => {
      tl.kill();
    };
  }, [selected, reduced, index, color]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const { lid: l, lift } = state.current;
    if (lid.current) lid.current.position.y = 2.32 + l * 0.75;
    if (art.current) {
      art.current.position.y = AY + lift * 0.55 + Math.sin(t * 1.2 + index) * 0.05;
      art.current.rotation.y += dt * (0.4 + lift * 0.8);
      art.current.scale.setScalar(1 + lift * 0.25 + (hover ? 0.06 : 0));
    }
    if (light.current) light.current.intensity = 2.5 + lift * 6 + (hover ? 1.5 : 0);
  });

  const choose = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    navigate('achievements', selected ? null : a.id);
  };

  return (
    <group position={pos} rotation={[0, facing, 0]}>
      {/* plinth */}
      <mesh material={m.marble} position={[0, 0.5, 0]}>
        <boxGeometry args={[1.0, 1.0, 1.0]} />
      </mesh>
      <mesh material={m.gold} position={[0, 1.03, 0]}>
        <boxGeometry args={[1.08, 0.06, 1.08]} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.04, 0]}>
        <boxGeometry args={[1.12, 0.08, 1.12]} />
      </mesh>
      {/* the glass case: panes with gilded corner posts */}
      <mesh material={m.glass} position={[0, 1.67, 0]} renderOrder={2}>
        <boxGeometry args={[0.92, 1.22, 0.92]} />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} material={m.gold} position={[x * 0.46, 1.67, z * 0.46]}>
            <boxGeometry args={[0.035, 1.22, 0.035]} />
          </mesh>
        )),
      )}
      <group ref={lid} position={[0, 2.32, 0]}>
        <mesh material={m.gold}>
          <boxGeometry args={[0.98, 0.06, 0.98]} />
        </mesh>
        <mesh material={m.gold} position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.06, 12, 8]} />
        </mesh>
      </group>
      {/* the artefact */}
      <group
        ref={art}
        position={[0, AY, 0]}
        onClick={choose}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <Artefact id={a.id} color={color} m={m} />
      </group>
      {/* an invisible hit box the size of the whole case */}
      <mesh visible={false} position={[0, 1.4, 0]} onClick={choose}>
        <boxGeometry args={[1.1, 2.6, 1.1]} />
      </mesh>
      <pointLight ref={light} color={color} intensity={2.5} distance={4} decay={1.8} position={[0, AY + 0.3, 0.6]} />
      <Html center position={[0, 0.6 - (index % 2) * 0.38, 0.56]} zIndexRange={[10, 0]} className="pointer-events-none">
        <span
          className={`room-tip ${selected ? 'room-tip--on' : ''} ${showLabel ? '' : 'room-tip--hidden'}`}
          style={{ borderColor: `${color}88` }}
        >
          {a.artefact}
        </span>
      </Html>
    </group>
  );
}

function Hall({ m }: { m: Mats }) {
  return (
    <group>
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 64]} />
      </mesh>
      {/* a carpet runs from the door to the cases */}
      <mesh material={m.carpet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 3.2]}>
        <planeGeometry args={[1.8, 9]} />
      </mesh>
      <mesh material={m.wall} position={[0, WH / 2, 0]}>
        <cylinderGeometry args={[R, R, WH, 64, 1, true]} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={i} material={m.stone} position={[Math.sin(a) * (R - 0.25), WH / 2, Math.cos(a) * (R - 0.25)]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.7, WH, 0.5]} />
          </mesh>
        );
      })}
      <mesh material={m.gold} position={[0, WH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.3, 0.12, 6, 64]} />
      </mesh>
      <mesh material={m.vault} position={[0, WH, 0]}>
        <sphereGeometry args={[R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

/** The Hall of Achievements: milestones and certifications as artefacts in glass cases. */
export function AchievementsRoom() {
  const m = useTrophyMaterials();
  const item = useWorld((s) => s.route.item);
  const phase = useWorld((s) => s.phase);
  const chosen = achievementIndex(item);
  const dust = useMemo(() => new Color('#ffe9b8').multiplyScalar(1.5), []);
  return (
    <group>
      <hemisphereLight args={['#7d84d0', '#1a1430', 1.1]} />
      <pointLight position={[0, 5.5, 1]} color="#ffcf8a" intensity={22} distance={16} decay={1.5} />
      <spotLight position={[0, WH + 3, 5]} angle={0.55} penumbra={0.8} intensity={40} distance={20} decay={1.5} color="#c9d4ff" />
      <Hall m={m} />
      {achievements.map((a, i) => (
        <TrophyCase key={a.id} index={i} m={m} selected={i === chosen} showLabel={phase === 'place'} />
      ))}
      <Sparkles count={60} scale={[12, 5, 8]} position={[0, 2.5, -1]} size={2.4} speed={0.12} color={dust} opacity={0.6} />
    </group>
  );
}
