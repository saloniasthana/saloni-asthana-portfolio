import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import gsap from 'gsap';
import {
  BackSide,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
  Vector3,
  type Group,
} from 'three';
import { useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { mulberry32 } from '../lib/random';
import { spellBurst } from '../world/Bursts';
import { OWLERY } from './rooms';
import { stoneWall, tiled } from './textures';

const { radius: R, wallHeight: WH, archHalf: ARCH, perch: PERCH, moon: MOON } = OWLERY;
const ARCH_R = R * Math.sin(ARCH) - 0.35;
const ARCH_SPRING = 3.0;

/** The wall across the arch: a flat panel spanning the gap in the round wall, with the arch cut out. */
const ARCH_WALL = (() => {
  const half = R * Math.sin(ARCH) + 0.3;
  const wall = new Shape();
  wall.moveTo(-half, 0);
  wall.lineTo(half, 0);
  wall.lineTo(half, WH);
  wall.lineTo(-half, WH);
  wall.closePath();
  const hole = new Path();
  hole.moveTo(-ARCH_R, 0);
  hole.lineTo(-ARCH_R, ARCH_SPRING);
  hole.absarc(0, ARCH_SPRING, ARCH_R, Math.PI, 0, true);
  hole.lineTo(ARCH_R, 0);
  hole.closePath();
  wall.holes.push(hole);
  return new ShapeGeometry(wall, 24);
})();

function useOwleryMaterials() {
  return useMemo(
    () => ({
      wall: new MeshStandardMaterial({ map: tiled(stoneWall(), 9, 2.2), roughness: 0.95, side: DoubleSide }),
      // the arch wall's UVs are in metres, so one stone tile spans about 3.4 m, as on the round wall
      archWall: new MeshStandardMaterial({ map: tiled(stoneWall(), 1 / 3.4, 1 / 3), roughness: 0.95, side: DoubleSide }),
      stone: new MeshStandardMaterial({ color: '#55537a', roughness: 0.85 }),
      floor: new MeshStandardMaterial({ color: '#3d2a1a', roughness: 0.85 }),
      wood: new MeshStandardMaterial({ color: '#4a2f1b', roughness: 0.75 }),
      roof: new MeshStandardMaterial({ color: '#24170e', roughness: 0.9, side: BackSide }),
      straw: new MeshStandardMaterial({ color: '#8a6d3b', roughness: 1 }),
      paper: new MeshStandardMaterial({ color: '#e9dcb8', roughness: 0.9, side: DoubleSide }),
      wax: new MeshStandardMaterial({ color: '#9c1f22', roughness: 0.45 }),
      ink: new MeshStandardMaterial({ color: '#0d0b14', roughness: 0.2, metalness: 0.3 }),
      iron: new MeshStandardMaterial({ color: '#26243a', metalness: 0.5, roughness: 0.5 }),
      flame: new MeshBasicMaterial({ color: new Color(4.4, 2.2, 0.7), toneMapped: false }),
      moon: new MeshBasicMaterial({ color: new Color('#f4ecd4').multiplyScalar(2.6), toneMapped: false, fog: false }),
      // owl
      feather: new MeshStandardMaterial({ color: '#7a5634', roughness: 0.9, flatShading: true }),
      featherDark: new MeshStandardMaterial({ color: '#4e341d', roughness: 0.9, flatShading: true }),
      belly: new MeshStandardMaterial({ color: '#d9c29a', roughness: 0.95, flatShading: true }),
      eye: new MeshBasicMaterial({ color: new Color('#ffb52e').multiplyScalar(1.6), toneMapped: false }),
      pupil: new MeshBasicMaterial({ color: '#08060a' }),
      beak: new MeshStandardMaterial({ color: '#3a2a1a', roughness: 0.6 }),
    }),
    [],
  );
}
type Mats = ReturnType<typeof useOwleryMaterials>;

/* ───────────── the tower top ───────────── */

function Tower({ m }: { m: Mats }) {
  const letters = useMemo(() => {
    const rand = mulberry32(77);
    return Array.from({ length: 9 }, () => {
      const a = rand() * Math.PI * 2;
      const r = 1.2 + rand() * 2.8;
      return { x: Math.sin(a) * r, z: Math.cos(a) * r, rot: rand() * Math.PI, w: 0.22 + rand() * 0.1 };
    }).filter((l) => !(l.z < -2 && Math.abs(l.x) < 2.5)); // keep the way to the arch clear
  }, []);
  return (
    <group>
      {/* floor boards, with straw strewn about */}
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 48]} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} material={m.wood} position={[-R + 0.36 + i * 0.7, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.04, R * 2 * Math.sqrt(Math.max(0, 1 - ((-R + 0.36 + i * 0.7) / R) ** 2))]} />
        </mesh>
      ))}
      {letters.map((l, i) => (
        <mesh key={i} material={m.paper} position={[l.x, 0.012 + i * 0.001, l.z]} rotation={[-Math.PI / 2, 0, l.rot]}>
          <planeGeometry args={[l.w, l.w * 0.7]} />
        </mesh>
      ))}
      {/* the round wall, open to the night in a great arch */}
      <mesh material={m.wall} position={[0, WH / 2, 0]}>
        <cylinderGeometry args={[R, R, WH, 48, 1, true, Math.PI + ARCH, Math.PI * 2 - ARCH * 2]} />
      </mesh>
      {/* the arch: a stone wall across the opening with an arch-shaped hole, and moulded jambs */}
      <mesh material={m.archWall} geometry={ARCH_WALL} position={[0, 0, -R * Math.cos(ARCH)]} />
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.stone} position={[s * (ARCH_R + 0.12), ARCH_SPRING / 2, -R * Math.cos(ARCH) + 0.05]}>
          <boxGeometry args={[0.28, ARCH_SPRING, 0.4]} />
        </mesh>
      ))}
      <mesh material={m.stone} position={[0, ARCH_SPRING, -R * Math.cos(ARCH) + 0.05]}>
        <torusGeometry args={[ARCH_R + 0.1, 0.16, 8, 32, Math.PI]} />
      </mesh>
      {/* the sill, running out into a little balcony */}
      <mesh material={m.stone} position={[0, -0.1, -R * Math.cos(ARCH) - 0.6]}>
        <boxGeometry args={[R * Math.sin(ARCH) * 2 + 0.4, 0.3, 1.6]} />
      </mesh>
      <mesh material={m.stone} position={[0, WH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.1, 0.2, 6, 48]} />
      </mesh>
      {/* a steep wooden roof with rafters */}
      <mesh material={m.roof} position={[0, WH + 2, 0]}>
        <coneGeometry args={[R + 0.2, 4, 24, 1, true]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} material={m.wood} position={[Math.sin(a) * R * 0.5, WH + 2, Math.cos(a) * R * 0.5]} rotation={[Math.cos(a) * -0.9, 0, Math.sin(a) * 0.9]}>
            <boxGeometry args={[0.12, 4.6, 0.12]} />
          </mesh>
        );
      })}
    </group>
  );
}

function Perch({ m, at, length = 1.5 }: { m: Mats; at: Vector3; length?: number }) {
  return (
    <group position={[at.x, 0, at.z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wood} position={[s * (length / 2 - 0.08), at.y / 2, 0]}>
          <cylinderGeometry args={[0.05, 0.07, at.y, 6]} />
        </mesh>
      ))}
      <mesh material={m.wood} position={[0, at.y - 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, length, 8]} />
      </mesh>
      <mesh material={m.straw} position={[0, 0.03, 0]} scale={[1, 0.15, 0.7]}>
        <sphereGeometry args={[0.6, 10, 6]} />
      </mesh>
    </group>
  );
}

/** The writing desk: a half-written letter, ink, quill, wax and a candle. */
function Desk({ m }: { m: Mats }) {
  return (
    <group position={[-2.3, 0, -1.6]} rotation={[0, 0.7, 0]}>
      <mesh material={m.wood} position={[0, 0.82, 0]}>
        <boxGeometry args={[1.5, 0.07, 0.8]} />
      </mesh>
      {[-0.65, 0.65].flatMap((x) =>
        [-0.32, 0.32].map((z) => (
          <mesh key={`${x}${z}`} material={m.wood} position={[x, 0.4, z]}>
            <boxGeometry args={[0.07, 0.8, 0.07]} />
          </mesh>
        )),
      )}
      <mesh material={m.paper} position={[0.05, 0.862, 0.02]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <planeGeometry args={[0.42, 0.56]} />
      </mesh>
      <mesh material={m.paper} position={[-0.42, 0.866, -0.05]} rotation={[-Math.PI / 2, 0, -0.3]}>
        <planeGeometry args={[0.3, 0.2]} />
      </mesh>
      <mesh material={m.wax} position={[-0.42, 0.875, -0.05]}>
        <cylinderGeometry args={[0.04, 0.045, 0.02, 12]} />
      </mesh>
      <mesh material={m.ink} position={[0.48, 0.9, -0.2]}>
        <cylinderGeometry args={[0.07, 0.08, 0.13, 12]} />
      </mesh>
      <mesh material={m.paper} position={[0.5, 1.08, -0.2]} rotation={[0.2, 0, -0.35]}>
        <coneGeometry args={[0.035, 0.42, 4]} />
      </mesh>
      <group position={[-0.55, 0.86, 0.22]}>
        <mesh material={m.paper}>
          <cylinderGeometry args={[0.04, 0.045, 0.22, 10]} />
        </mesh>
        <mesh material={m.flame} position={[0, 0.17, 0]}>
          <coneGeometry args={[0.035, 0.1, 8]} />
        </mesh>
        <pointLight position={[0, 0.3, 0]} color="#ffb070" intensity={5} distance={5} decay={1.7} />
      </group>
    </group>
  );
}

/* ───────────── the owl ───────────── */

function OwlModel({ m, wings, head, letter }: {
  m: Mats;
  wings: RefObject<[Group | null, Group | null]>;
  head: RefObject<Group | null>;
  letter: RefObject<Group | null>;
}) {
  return (
    <group>
      {/* body and belly */}
      <mesh material={m.feather} position={[0, 0.36, 0]} scale={[1, 1.25, 0.92]}>
        <icosahedronGeometry args={[0.3, 1]} />
      </mesh>
      <mesh material={m.belly} position={[0, 0.33, 0.1]} scale={[0.82, 1.05, 0.7]}>
        <icosahedronGeometry args={[0.27, 1]} />
      </mesh>
      {/* tail */}
      <mesh material={m.featherDark} position={[0, 0.06, -0.18]} rotation={[-0.5, 0, 0]}>
        <coneGeometry args={[0.13, 0.3, 5]} />
      </mesh>
      {/* talons, and the letter they carry */}
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} material={m.beak} position={[x, 0.0, 0.05]}>
          <boxGeometry args={[0.06, 0.04, 0.1]} />
        </mesh>
      ))}
      <group ref={letter} position={[0, -0.08, 0.04]} visible={false}>
        <mesh material={m.paper} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.32, 0.03, 0.22]} />
        </mesh>
        <mesh material={m.wax} position={[0, 0.02, 0.02]} rotation={[0.2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.02, 12]} />
        </mesh>
      </group>
      {/* head with facial disc, eyes, beak and ear tufts */}
      <group ref={head} position={[0, 0.78, 0]}>
        <mesh material={m.feather} scale={[1.1, 0.95, 1]}>
          <icosahedronGeometry args={[0.24, 1]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh material={m.belly} position={[s * 0.09, 0.0, 0.17]} scale={[1, 1, 0.4]}>
              <sphereGeometry args={[0.1, 14, 10]} />
            </mesh>
            <mesh material={m.eye} position={[s * 0.09, 0.01, 0.21]}>
              <sphereGeometry args={[0.048, 12, 8]} />
            </mesh>
            <mesh material={m.pupil} position={[s * 0.09, 0.01, 0.25]}>
              <sphereGeometry args={[0.022, 10, 6]} />
            </mesh>
            <mesh material={m.featherDark} position={[s * 0.14, 0.21, 0]} rotation={[0, 0, -s * 0.35]}>
              <coneGeometry args={[0.045, 0.16, 4]} />
            </mesh>
          </group>
        ))}
        <mesh material={m.beak} position={[0, -0.06, 0.23]} rotation={[Math.PI / 2 + 0.4, 0, 0]}>
          <coneGeometry args={[0.03, 0.08, 4]} />
        </mesh>
      </group>
      {/* wings: each pivots at the shoulder */}
      {[-1, 1].map((s, i) => (
        <group
          key={s}
          ref={(g) => {
            if (wings.current) wings.current[i] = g;
          }}
          position={[s * 0.25, 0.52, -0.02]}
        >
          <mesh material={m.featherDark} position={[s * 0.32, 0, 0]} scale={[0.4, 0.055, 0.2]}>
            <icosahedronGeometry args={[1, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * The owl lives on its perch: it breathes, looks around and blinks. Each time a
 * letter is sent it takes the letter and flies out of the arch toward the moon,
 * then comes home a little later.
 */
function Owl({ m }: { m: Mats }) {
  const reduced = useReducedMotion();
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const letter = useRef<Group>(null);
  const wings = useRef<[Group | null, Group | null]>([null, null]);
  const flight = useRef({ p: 0, flying: 0, hop: 0 });
  const flights = useWorld((s) => s.owlFlights);
  const seen = useRef(flights);

  const path = useMemo(() => {
    const out = new Vector3().subVectors(MOON, PERCH).normalize();
    return new CatmullRomCurve3([
      PERCH.clone(),
      PERCH.clone().add(new Vector3(-0.4, 1.2, 0.8)),
      new Vector3(0, 3.0, -R + 0.5),
      new Vector3(0, 4.5, -R - 6),
      PERCH.clone().add(out.multiplyScalar(38)),
    ]);
  }, []);

  useEffect(() => {
    if (flights === seen.current) return;
    seen.current = flights;
    const f = flight.current;
    const carried = letter.current;
    const tl = gsap.timeline();
    if (reduced) {
      // no flight: the owl simply takes the letter (it shows briefly in its talons)
      tl.call(() => letter.current && (letter.current.visible = true));
      tl.call(() => letter.current && (letter.current.visible = false), [], 1.5);
      return () => {
        tl.kill();
      };
    }
    tl.call(() => {
      if (letter.current) letter.current.visible = true;
      spellBurst(PERCH.clone().add(new Vector3(0, 0.5, 0)), '#ffe2a0', 0.5);
    });
    tl.to(f, { flying: 1, duration: 0.3 }, 0);
    tl.to(f, { p: 1, duration: 5.5, ease: 'power1.in' }, 0.2);
    // home again, empty-taloned, after a little while
    tl.call(() => letter.current && (letter.current.visible = false), [], 6);
    tl.to(f, { p: 0, duration: 4.5, ease: 'power2.out' }, 9);
    tl.to(f, { flying: 0, duration: 0.4 }, 13.2);
    return () => {
      tl.kill();
      f.p = 0;
      f.flying = 0;
      if (carried) carried.visible = false;
    };
  }, [flights, reduced]);

  useFrame((s) => {
    const g = root.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    const { p, flying, hop } = flight.current;
    const [wl, wr] = wings.current;
    if (flying > 0.01 && p > 0.001) {
      const at = path.getPointAt(Math.min(p, 0.999));
      const ahead = path.getPointAt(Math.min(p + 0.01, 1));
      g.position.copy(at);
      // facing the way it flies; on the way home the path runs backwards, so it looks back along it
      const back = !letter.current?.visible;
      if (back) g.lookAt(at.clone().multiplyScalar(2).sub(ahead));
      else g.lookAt(ahead);
      g.scale.setScalar(Math.max(0.01, 1 - Math.max(0, p - 0.55) * 2.2));
      const flap = Math.sin(t * 16) * 0.75;
      if (wl) wl.rotation.z = flap;
      if (wr) wr.rotation.z = -flap;
      if (head.current) head.current.rotation.y = 0;
    } else {
      g.position.set(PERCH.x, PERCH.y + Math.sin(hop * Math.PI) * 0.25, PERCH.z);
      g.rotation.set(0, 0.25, 0);
      g.scale.setScalar(1 + Math.sin(t * 1.6) * 0.012);
      const open = Math.sin(hop * Math.PI);
      // folded: each wing hangs down along the body (the left wing reaches toward -x, so it turns the other way)
      if (wl) wl.rotation.z = 1.25 - open * 1.6 * Math.abs(Math.sin(t * 14));
      if (wr) wr.rotation.z = -1.25 + open * 1.6 * Math.abs(Math.sin(t * 14));
      // looks around now and then
      if (head.current) {
        const look = Math.sin(t * 0.35) * Math.sin(t * 0.13);
        head.current.rotation.y = Math.round(look * 3) * 0.35;
        head.current.scale.y = Math.sin(t * 0.9) > 0.995 ? 0.85 : 1; // a slow blink
      }
    }
  });

  const ruffle = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || flight.current.flying > 0.01) return;
    e.stopPropagation();
    gsap.fromTo(flight.current, { hop: 0 }, { hop: 1, duration: reduced ? 0.01 : 0.9, ease: 'none' });
  };

  return (
    <group
      ref={root}
      position={PERCH}
      onClick={ruffle}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    >
      <OwlModel m={m} wings={wings} head={head} letter={letter} />
    </group>
  );
}

/** The Owl Tower: Contact. The top of a tower, open to the moon, where an owl waits for your letter. */
export function OwlTowerRoom() {
  const m = useOwleryMaterials();
  const dust = useMemo(() => new Color('#cdd8ff').multiplyScalar(1.4), []);
  return (
    <group>
      <hemisphereLight args={['#6d74c4', '#1a1028', 0.9]} />
      <directionalLight position={[MOON.x, MOON.y, MOON.z]} intensity={1.6} color="#c9d4ff" />
      <pointLight position={[0, 4.5, 0]} color="#ffb070" intensity={6} distance={9} decay={1.6} />
      <Stars radius={90} depth={40} count={2500} factor={4} saturation={0} fade speed={0.4} />
      <mesh material={m.moon} position={MOON}>
        <sphereGeometry args={[4, 32, 16]} />
      </mesh>
      <Tower m={m} />
      <Perch m={m} at={new Vector3(PERCH.x, PERCH.y - 0.04, PERCH.z)} />
      <Perch m={m} at={new Vector3(2.9, 2.3, -1.2)} length={1.1} />
      <Desk m={m} />
      <Owl m={m} />
      <Sparkles count={40} scale={[8, 5, 8]} position={[0, 2.5, 0]} size={2} speed={0.1} color={dust} opacity={0.5} />
    </group>
  );
}
