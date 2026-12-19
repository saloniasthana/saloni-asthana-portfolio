import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import {
  AdditiveBlending,
  BackSide,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  type Group,
} from 'three';
import { disciplines } from '../data';
import { navigate, useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { spellBurst } from '../world/Bursts';
import { getRuneTexture } from '../world/runeTexture';
import { CHAMBER, crystalAngle, crystalPosition } from './rooms';
import { flagstones, stoneWall, tiled } from './textures';
import { makeBeamMaterial, makeCrystalMaterial, makeVaultMaterial } from './roomShaders';

const { radius: R, wallHeight: WH } = CHAMBER;

/** A tall, faceted crystal: an octahedron stretched upward (flat shading comes free: it is non-indexed). */
const CRYSTAL_GEO = new OctahedronGeometry(0.42, 0);
CRYSTAL_GEO.scale(1, 1.75, 1);
const SHARD_GEO = new OctahedronGeometry(0.09, 0);
SHARD_GEO.scale(1, 1.6, 1);

function useChamberMaterials() {
  return useMemo(() => {
    const stone = stoneWall();
    const floor = flagstones();
    return {
      wall: new MeshStandardMaterial({ map: tiled(stone, 15, 2.2), roughness: 0.95, side: BackSide }),
      floor: new MeshStandardMaterial({ map: tiled(floor, 5, 5), roughness: 0.7, metalness: 0.05 }),
      stone: new MeshStandardMaterial({ color: '#4d4b70', roughness: 0.85 }),
      stoneLight: new MeshStandardMaterial({ color: '#66648c', roughness: 0.8 }),
      gold: new MeshStandardMaterial({ color: '#c9a45c', metalness: 0.7, roughness: 0.35 }),
      vault: makeVaultMaterial([60, 22]),
      beam: makeBeamMaterial(),
      rune: new MeshBasicMaterial({
        map: getRuneTexture(),
        color: new Color('#e8c87a').multiplyScalar(0.9),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
      iron: new MeshStandardMaterial({ color: '#26243a', metalness: 0.5, roughness: 0.5 }),
      flame: new MeshBasicMaterial({ color: new Color(4.4, 2.2, 0.7), toneMapped: false }),
      moon: new MeshBasicMaterial({ color: new Color('#f4ecd4').multiplyScalar(2.4), toneMapped: false }),
    };
  }, []);
}

function Structure({ m }: { m: ReturnType<typeof useChamberMaterials> }) {
  return (
    <group>
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 64]} />
      </mesh>
      {/* the great rune circle, faintly glowing */}
      <mesh material={m.rune} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[14.5, 14.5]} />
      </mesh>
      <mesh material={m.wall} position={[0, WH / 2, 0]}>
        <cylinderGeometry args={[R, R, WH, 64, 1, true]} />
      </mesh>
      {/* pilasters around the wall and a cornice at the dome's spring */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <mesh key={i} material={m.stone} position={[Math.sin(a) * (R - 0.2), WH / 2, Math.cos(a) * (R - 0.2)]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.6, WH, 0.4]} />
          </mesh>
        );
      })}
      <mesh material={m.stone} position={[0, WH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.25, 0.25, 6, 64]} />
      </mesh>
      {/* torches in iron brackets between the pilasters */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * (R - 0.35), 3.1, Math.cos(a) * (R - 0.35)]} rotation={[0, a, 0]}>
            <mesh material={m.iron} position={[0, -0.2, 0.08]} rotation={[0.35, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.035, 0.6, 6]} />
            </mesh>
            <mesh material={m.iron} position={[0, 0.08, -0.02]}>
              <cylinderGeometry args={[0.13, 0.07, 0.16, 8]} />
            </mesh>
            <mesh material={m.flame} position={[0, 0.3, -0.02]}>
              <coneGeometry args={[0.11, 0.38, 8]} />
            </mesh>
          </group>
        );
      })}
      {/* four great pillars on the diagonals */}
      {[45, 135, 225, 315].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <group key={deg} position={[Math.sin(a) * 8.2, 0, Math.cos(a) * 8.2]}>
            <mesh material={m.stoneLight} position={[0, 0.25, 0]}>
              <boxGeometry args={[1.25, 0.5, 1.25]} />
            </mesh>
            <mesh material={m.stone} position={[0, WH / 2, 0]}>
              <cylinderGeometry args={[0.42, 0.48, WH, 12]} />
            </mesh>
            <mesh material={m.stoneLight} position={[0, WH - 0.2, 0]}>
              <boxGeometry args={[1.1, 0.4, 1.1]} />
            </mesh>
          </group>
        );
      })}
      {/* the starry dome, open at the top to the moon */}
      <mesh material={m.vault} position={[0, WH, 0]}>
        <sphereGeometry args={[R, 48, 18, 0, Math.PI * 2, 0.16, Math.PI / 2 - 0.16]} />
      </mesh>
      <mesh material={m.moon} position={[1.2, WH + 14, -1.6]}>
        <sphereGeometry args={[1.1, 20, 12]} />
      </mesh>
      {/* moonlight pouring through the oculus onto the dais */}
      <mesh material={m.beam} position={[0, (WH + 8.8) / 2, 0]}>
        <cylinderGeometry args={[1.35, 2.5, WH + 8.8, 40, 1, true]} />
      </mesh>
      {/* the stepped dais */}
      {[
        [2.1, 0.15],
        [1.55, 0.45],
        [1.0, 0.75],
      ].map(([r, y]) => (
        <mesh key={r} material={r === 1.0 ? m.stoneLight : m.stone} position={[0, y, 0]}>
          <cylinderGeometry args={[r, r + 0.08, 0.3, 40]} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── the heart crystal above the dais ───────────── */

function Heart() {
  const ref = useRef<Group>(null);
  const mat = useMemo(() => makeCrystalMaterial('#e9dcff'), []);
  useFrame((s) => {
    const g = ref.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    g.rotation.y = t * 0.35;
    g.position.y = 2.3 + Math.sin(t * 0.9) * 0.12;
  });
  return (
    <group ref={ref}>
      <mesh geometry={CRYSTAL_GEO} material={mat} scale={1.15} raycast={() => null} />
      <pointLight color="#d9ccff" intensity={6} distance={7} decay={1.8} />
    </group>
  );
}

/* ───────────── a discipline crystal on its pedestal ───────────── */

function DisciplineCrystal({ index, selected, showLabel }: { index: number; selected: boolean; showLabel: boolean }) {
  const d = disciplines[index];
  const reduced = useReducedMotion();
  const lift = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const shards = useRef<Group>(null);
  const base = useRef({ y: CHAMBER.crystalY });
  const [hover, setHover] = useState(false);
  const mat = useMemo(() => makeCrystalMaterial(d.color), [d.color]);
  const shardMat = useMemo(() => new MeshBasicMaterial({ color: new Color(d.color).multiplyScalar(2.2), toneMapped: false }), [d.color]);
  const pos = useMemo(() => crystalPosition(index, 0), [index]);
  const facing = crystalAngle(index);

  // chosen: the crystal rises and turns half a circle, and a burst of its color fills the air
  useEffect(() => {
    const sp = spin.current;
    if (!sp) return;
    const tl = gsap.timeline();
    if (selected) {
      tl.to(base.current, { y: CHAMBER.crystalY + 0.45, duration: reduced ? 0 : 0.7, ease: 'back.out(1.4)' }, 0);
      tl.to(sp.rotation, { y: sp.rotation.y + Math.PI, duration: reduced ? 0 : 1.1, ease: 'power3.out' }, 0);
      if (!reduced) {
        tl.add(() => spellBurst(crystalPosition(index, CHAMBER.crystalY + 0.45), d.color, 0.8), 0.25);
      }
    } else {
      tl.to(base.current, { y: CHAMBER.crystalY, duration: reduced ? 0 : 0.6, ease: 'power2.out' }, 0);
    }
    return () => {
      tl.kill();
    };
  }, [selected, reduced, index, d.color]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const boost = selected ? 1.55 : hover ? 1.3 : 1;
    mat.uniforms.uBoost.value += (boost - mat.uniforms.uBoost.value) * Math.min(1, dt * 6);
    if (spin.current) spin.current.rotation.y += dt * (selected ? 0.6 : 0.25);
    if (shards.current) shards.current.rotation.y = -t * 0.8 + index;
    if (lift.current) lift.current.position.y = base.current.y + Math.sin(t * 1.1 + index) * 0.06;
  });

  const choose = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    navigate('crystals', selected ? null : d.id);
  };

  return (
    <group position={pos}>
      {/* pedestal */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.34, 0.46, 1.0, 10]} />
        <meshStandardMaterial color="#4d4b70" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.03, 0]}>
        <cylinderGeometry args={[0.52, 0.42, 0.08, 10]} />
        <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.35} />
      </mesh>
      <group ref={lift} position={[0, CHAMBER.crystalY, 0]}>
        <group
          ref={spin}
          scale={hover || selected ? 1.12 : 1}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHover(false);
            document.body.style.cursor = 'auto';
          }}
          onClick={choose}
        >
          <mesh geometry={CRYSTAL_GEO} material={mat} scale={1.3} />
          {/* an invisible, larger hit area so the slim crystal is easy to click */}
          <mesh visible={false}>
            <cylinderGeometry args={[0.65, 0.65, 2.1, 8]} />
          </mesh>
        </group>
        <group ref={shards}>
          {[0, 1, 2].map((k) => {
            const a = (k / 3) * Math.PI * 2;
            return (
              <mesh
                key={k}
                geometry={SHARD_GEO}
                material={shardMat}
                position={[Math.sin(a) * 0.72, Math.sin(a * 2) * 0.25, Math.cos(a) * 0.72]}
                raycast={() => null}
              />
            );
          })}
        </group>
        <pointLight color={d.color} intensity={selected ? 7 : 3.5} distance={4.5} decay={1.8} />
      </group>
      {/* always mounted (adding and removing Html roots mid-render upsets React); faded instead */}
      <Html
        center
        position={[Math.sin(facing) * 0.2, 0.25, Math.cos(facing) * 0.2]}
        zIndexRange={[10, 0]}
        className="pointer-events-none"
      >
        <span
          className={`room-tip ${selected ? 'room-tip--on' : ''} ${showLabel ? '' : 'room-tip--hidden'}`}
          style={{ borderColor: `${d.color}88` }}
        >
          {d.name}
        </span>
      </Html>
    </group>
  );
}

/** The Crystal Chamber: Skills. Five discipline crystals ring a moonlit dais. */
export function CrystalChamberRoom() {
  const m = useChamberMaterials();
  const item = useWorld((s) => s.route.item);
  const phase = useWorld((s) => s.phase);
  const dust = useMemo(() => new Color('#cdd8ff').multiplyScalar(1.6), []);
  return (
    <group>
      <hemisphereLight args={['#6d74c4', '#1a1430', 1.0]} />
      {[-1, 1].map((x) => (
        <pointLight key={x} position={[x * 7.5, 4, -1]} color="#ffb070" intensity={10} distance={11} decay={1.6} />
      ))}
      <spotLight position={[0, WH + 8, 0]} angle={0.32} penumbra={0.7} intensity={60} distance={30} decay={1.6} color="#b9c8ff" />
      <Structure m={m} />
      <Heart />
      {disciplines.map((d, i) => (
        <DisciplineCrystal key={d.id} index={i} selected={item === d.id} showLabel={phase === 'place'} />
      ))}
      <Sparkles count={70} scale={[3.6, WH + 2, 3.6]} position={[0, WH / 2, 0]} size={2.6} speed={0.15} color={dust} opacity={0.7} />
    </group>
  );
}
