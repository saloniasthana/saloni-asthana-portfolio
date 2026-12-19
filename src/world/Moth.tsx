import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, Shape, ShapeGeometry, Vector3, type Group } from 'three';
import { useWorld } from '../store/useWorld';
import type { PlaceId } from '../types/content';
import { casePosition, landingCenter } from '../rooms/rooms';
import { spellBurst } from './Bursts';
import { sfx } from '../audio/sound';

/**
 * The golden clockwork moth hides at one of these spots each visit: two on the
 * island, one in every room. `room: null` means out on the island.
 */
export const MOTH_SPOTS: { room: PlaceId | null; pos: Vector3; scale: number; hint: string }[] = [
  { room: null, pos: new Vector3(1.5, 1.9, 8.7), scale: 3.4, hint: 'by the Great Hall’s door' },
  { room: null, pos: new Vector3(-4.0, 2.3, 5.2), scale: 3.4, hint: 'near the Crystal Chamber' },
  { room: 'hall', pos: new Vector3(3.6, 2.9, -9), scale: 1, hint: 'among the floating candles' },
  { room: 'crystals', pos: new Vector3(-5.3, 2.3, -5.1), scale: 1, hint: 'by a pillar of the Crystal Chamber' },
  { room: 'stairs', pos: landingCenter(2, 4.7).add(new Vector3(0, 1.4, 0)), scale: 1, hint: 'on a landing of the staircase' },
  { room: 'archives', pos: new Vector3(0.9, 6.45, 1.4), scale: 1, hint: 'drawn to the Archives’ chandelier' },
  { room: 'achievements', pos: casePosition(3, 2.85), scale: 1, hint: 'resting on a glass case' },
  { room: 'owl', pos: new Vector3(2.9, 2.7, -1.2), scale: 1, hint: 'on the owl’s spare perch' },
];

const WING = (() => {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.08, 0.16, 0.3, 0.2, 0.34, 0.06);
  s.bezierCurveTo(0.36, -0.04, 0.22, -0.1, 0.14, -0.2);
  s.bezierCurveTo(0.08, -0.12, 0.02, -0.06, 0, 0);
  return new ShapeGeometry(s, 10);
})();

/** A golden moth of gears and gilt wings, fluttering around its hiding place. Click it to catch it. */
export function Moth() {
  const spot = MOTH_SPOTS[useWorld((s) => s.mothSpot)];
  const room = useWorld((s) => s.room);
  const revealed = useWorld((s) => s.revelioUntil);
  const root = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const [caught, setCaught] = useState(false);
  const [gone, setGone] = useState(false);
  const [lit, setLit] = useState(false);
  const flyAway = useRef(0);

  // "revelio" makes the moth glow and name itself for a few seconds
  useEffect(() => {
    const left = revealed - Date.now();
    if (left <= 0) return;
    setLit(true);
    const t = window.setTimeout(() => setLit(false), left);
    return () => window.clearTimeout(t);
  }, [revealed]);
  const mats = useMemo(
    () => ({
      gold: new MeshStandardMaterial({ color: '#d9b25f', metalness: 0.85, roughness: 0.25 }),
      wing: new MeshStandardMaterial({
        color: '#f2d68f',
        metalness: 0.6,
        roughness: 0.3,
        emissive: new Color('#c9a45c'),
        emissiveIntensity: 0.35,
        side: DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
      glow: new MeshBasicMaterial({ color: new Color('#ffd88a').multiplyScalar(2.4), toneMapped: false }),
    }),
    [],
  );
  const here = spot.room === room;

  useFrame((s, dt) => {
    const g = root.current;
    if (!g || !here) return;
    const t = s.clock.elapsedTime;
    // a lazy figure-of-eight around the spot, with a little bob
    const p = spot.pos;
    let y = p.y + Math.sin(t * 2.3) * 0.08 * spot.scale;
    if (caught) {
      flyAway.current = Math.min(1, flyAway.current + dt * 0.5);
      if (flyAway.current >= 1) setGone(true);
      y += flyAway.current * flyAway.current * 6 * spot.scale;
    }
    g.position.set(p.x + Math.sin(t * 0.7) * 0.35 * spot.scale, y, p.z + Math.sin(t * 1.4) * 0.18 * spot.scale);
    g.rotation.y = Math.cos(t * 0.7) * 0.9;
    const flap = Math.sin(t * (caught ? 40 : 22)) * 0.9;
    if (left.current) left.current.rotation.y = 0.35 + flap;
    if (right.current) right.current.rotation.y = -0.35 - flap;
    const size = spot.scale * (lit ? 1.5 : 1) * (1 - flyAway.current);
    g.scale.setScalar(Math.max(0.001, size));
    mats.wing.emissiveIntensity = lit ? 1.4 : 0.35 + Math.sin(t * 3) * 0.1;
  });

  if (!here || gone) return null;

  const catchIt = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || caught) return;
    e.stopPropagation();
    setCaught(true);
    sfx('moth');
    spellBurst(root.current?.position.clone() ?? spot.pos.clone(), '#ffd88a', 0.6 * spot.scale);
    useWorld.getState().catchMoth();
  };

  return (
    <group
      ref={root}
      position={spot.pos}
      onClick={catchIt}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    >
      {/* body: a gilt capsule with a gear on its back and a glowing heart */}
      <mesh material={mats.gold} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.035, 0.16, 4, 8]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.04, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.05, 0.012, 4, 12]} />
      </mesh>
      <mesh material={mats.glow} position={[0, 0.02, 0.02]}>
        <sphereGeometry args={[0.025, 8, 6]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.gold} position={[s * 0.025, 0.03, 0.11]} rotation={[-0.9, 0, s * 0.4]}>
          <cylinderGeometry args={[0.004, 0.004, 0.12, 3]} />
        </mesh>
      ))}
      {/* wings, hinged along the body */}
      <group ref={left} position={[-0.02, 0.01, 0]}>
        <mesh geometry={WING} material={mats.wing} rotation={[-Math.PI / 2, 0, Math.PI]} />
      </group>
      <group ref={right} position={[0.02, 0.01, 0]}>
        <mesh geometry={WING} material={mats.wing} rotation={[-Math.PI / 2, Math.PI, Math.PI]} />
      </group>
      {/* a generous, invisible catching net */}
      <mesh visible={false}>
        <sphereGeometry args={[0.32, 8, 6]} />
      </mesh>
      {/* always mounted (adding Html roots mid-render upsets React); hidden until revealed */}
      <Html center position={[0, 0.3, 0]} zIndexRange={[10, 0]} className="pointer-events-none">
        <span className={`room-tip room-tip--moth ${lit ? 'room-tip--on' : 'room-tip--hidden'}`}>A clockwork moth!</span>
      </Html>
    </group>
  );
}
