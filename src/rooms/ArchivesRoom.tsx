import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three';
import { disciplines, projects } from '../data';
import { navigate, useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { mulberry32 } from '../lib/random';
import { spellBurst } from '../world/Bursts';
import { getRuneTexture } from '../world/runeTexture';
import { ARCHIVES, SECRET, bookIndex, secretAngles } from './rooms';
import { CREST_BY_DISCIPLINE, bookCover, bookPage, flagstones, secretBoard, tiled } from './textures';

const { radius: R, wallHeight: WH, orbitRadius: OR, orbitY: OY, reading: READING } = ARCHIVES;

/** Which discipline's color each tome is bound in. TODO(Saloni): change if another fits better. */
const BINDING: Record<string, string> = {
  'vahanhelp-apps': 'interfaces',
  medibot: 'oracle',
  quickgpt: 'forge',
};

function bindingOf(id: string, i: number) {
  return disciplines.find((d) => d.id === BINDING[id]) ?? disciplines[i % disciplines.length];
}

/** the wall section that is secretly a door (angles around the room) */
const GAP = secretAngles();

const SHELF_ROWS = [0.25, 1.35, 2.45, 3.55, 4.65, 5.75];
const UPRIGHTS = 24;
const BOOK_W = 1.0;
const BOOK_H = 1.4;

function useArchiveMaterials() {
  return useMemo(
    () => ({
      floor: new MeshStandardMaterial({ map: tiled(flagstones(), 5, 5), color: '#b9a48a', roughness: 0.75 }),
      back: new MeshStandardMaterial({ color: '#1c120b', roughness: 0.9, side: BackSide }),
      wood: new MeshStandardMaterial({ color: '#4a2f1b', roughness: 0.75 }),
      woodDark: new MeshStandardMaterial({ color: '#2a1a0f', roughness: 0.85 }),
      plank: new MeshStandardMaterial({ color: '#4a2f1b', roughness: 0.75, side: DoubleSide }),
      dome: new MeshStandardMaterial({ color: '#1a110b', roughness: 0.9, side: BackSide }),
      gold: new MeshStandardMaterial({ color: '#c9a45c', metalness: 0.7, roughness: 0.35 }),
      iron: new MeshStandardMaterial({ color: '#26243a', metalness: 0.5, roughness: 0.5 }),
      leather: new MeshStandardMaterial({ roughness: 0.7 }),
      flame: new MeshBasicMaterial({ color: new Color(4.4, 2.2, 0.7), toneMapped: false }),
      rune: new MeshBasicMaterial({
        map: getRuneTexture(),
        color: new Color('#7fe0b0').multiplyScalar(0.7),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    }),
    [],
  );
}
type Mats = ReturnType<typeof useArchiveMaterials>;

/* ───────────── the room: shelves of old books round the walls, under a wooden dome ───────────── */

const SPINE_COLORS = ['#5a1d1d', '#6b2a16', '#1f3d2b', '#203250', '#3b2416', '#4a1f3a', '#5c4a1c', '#2b2b2b', '#6e5531'];

/** About three thousand books in one draw call, each a little different. */
function Shelves({ m }: { m: Mats }) {
  const books = useRef<InstancedMesh>(null);
  const { count, layout } = useMemo(() => {
    const rand = mulberry32(4242);
    const out: { pos: Vector3; rot: [number, number, number]; scale: Vector3; color: Color }[] = [];
    const r = R - 0.36;
    const seg = (Math.PI * 2) / UPRIGHTS;
    for (let row = 0; row < SHELF_ROWS.length - 1; row++) {
      const base = SHELF_ROWS[row] + 0.04;
      for (let s = 0; s < UPRIGHTS; s++) {
        if (s === SECRET.segment) continue; // the hidden door carries its own books
        let a = s * seg + 0.012;
        const end = (s + 1) * seg - 0.012;
        while (a < end) {
          const w = 0.06 + rand() * 0.07;
          const da = w / r;
          if (a + da > end) break;
          if (rand() < 0.05) {
            a += da * 1.5; // a gap where a book has been taken out
            continue;
          }
          const h = 0.62 + rand() * 0.36;
          const d = 0.36 + rand() * 0.14;
          const lean = rand() < 0.06 ? (rand() - 0.5) * 0.5 : 0;
          const mid = a + da / 2;
          out.push({
            pos: new Vector3(Math.sin(mid) * (r - d / 2 + 0.2), base + h / 2, Math.cos(mid) * (r - d / 2 + 0.2)),
            rot: [0, mid, lean],
            scale: new Vector3(w * 0.92, h, d),
            color: new Color(SPINE_COLORS[Math.floor(rand() * SPINE_COLORS.length)]).multiplyScalar(0.8 + rand() * 0.5),
          });
          a += da;
        }
      }
    }
    return { count: out.length, layout: out };
  }, []);
  const geo = useMemo(() => new BoxGeometry(1, 1, 1), []);

  useEffect(() => {
    const mesh = books.current!;
    const dummy = new Object3D();
    layout.forEach((b, i) => {
      dummy.position.copy(b.pos);
      dummy.rotation.set(...b.rot);
      dummy.scale.copy(b.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, b.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [layout]);

  const top = SHELF_ROWS[SHELF_ROWS.length - 1];
  return (
    <group>
      <mesh material={m.back} position={[0, WH / 2, 0]}>
        <cylinderGeometry args={[R, R, WH, 64, 1, true, GAP.a1, Math.PI * 2 - GAP.seg]} />
      </mesh>
      {SHELF_ROWS.map((y) => (
        <mesh key={y} material={m.plank} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[R - 0.62, R, 72, 1, GAP.a1 - Math.PI / 2, Math.PI * 2 - GAP.seg]} />
        </mesh>
      ))}
      {Array.from({ length: UPRIGHTS }, (_, i) => {
        const a = (i / UPRIGHTS) * Math.PI * 2;
        return (
          <mesh key={i} material={m.woodDark} position={[Math.sin(a) * (R - 0.32), top / 2 + 0.1, Math.cos(a) * (R - 0.32)]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.16, top + 0.2, 0.62]} />
          </mesh>
        );
      })}
      {/* carved cornice above the shelves */}
      <mesh material={m.wood} position={[0, top + 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.35, 0.3, 6, 64]} />
      </mesh>
      <instancedMesh ref={books} args={[geo, m.leather, count]} raycast={() => null} />
    </group>
  );
}

function Room({ m }: { m: Mats }) {
  return (
    <group>
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 64]} />
      </mesh>
      <mesh material={m.rune} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[9, 9]} />
      </mesh>
      {/* the dome, with gilded ribs */}
      <mesh material={m.dome} position={[0, WH, 0]}>
        <sphereGeometry args={[R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} material={m.gold} position={[0, WH, 0]} rotation={[0, (i / 6) * Math.PI, 0]}>
          <torusGeometry args={[R - 0.08, 0.07, 4, 48, Math.PI]} />
        </mesh>
      ))}
      {/* the reading desk the chosen book floats above */}
      <group position={[READING.x, 0, READING.z]}>
        <mesh material={m.woodDark} position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.7, 0.8, 0.16, 16]} />
        </mesh>
        <mesh material={m.wood} position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.14, 0.22, 1.0, 10]} />
        </mesh>
        <mesh material={m.wood} position={[0, 1.2, 0.05]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[1.3, 0.08, 0.9]} />
        </mesh>
        <mesh material={m.gold} position={[0, 1.2, 0.48]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[1.3, 0.05, 0.05]} />
        </mesh>
      </group>
      <Chandelier m={m} />
    </group>
  );
}

function Chandelier({ m }: { m: Mats }) {
  const y = WH - 1.3;
  return (
    <group position={[0, y, 0]}>
      <mesh material={m.iron} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.05, 6, 40]} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} material={m.iron} position={[Math.sin(a) * 0.75, 1.0, Math.cos(a) * 0.75]} rotation={[Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6]}>
            <cylinderGeometry args={[0.015, 0.015, 2.3, 4]} />
          </mesh>
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * 1.5, 0.12, Math.cos(a) * 1.5]}>
            <mesh material={m.leather} position={[0, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.2, 6]} />
            </mesh>
            <mesh material={m.flame} position={[0, 0.17, 0]}>
              <coneGeometry args={[0.04, 0.13, 6]} />
            </mesh>
          </group>
        );
      })}
      <pointLight color="#ffb070" intensity={26} distance={16} decay={1.4} />
    </group>
  );
}

/* ───────────── a project's tome, orbiting until chosen ───────────── */

const COVER_GEO = new BoxGeometry(BOOK_W, BOOK_H, 0.04);
const PAGES_GEO = new BoxGeometry(BOOK_W - 0.06, BOOK_H - 0.06, 0.15);
const SPINE_GEO = new BoxGeometry(0.05, BOOK_H, 0.24);

function Tome({ index, count, selected, anySelected, showLabel }: {
  index: number;
  count: number;
  selected: boolean;
  anySelected: boolean;
  showLabel: boolean;
}) {
  const p = projects[index];
  const d = bindingOf(p.id, index);
  const reduced = useReducedMotion();
  const root = useRef<Group>(null);
  const cover = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const anim = useRef({ s: 0, open: 0, away: 0 });

  const mats = useMemo(() => {
    const leather = new MeshStandardMaterial({ color: new Color(d.color).multiplyScalar(0.35), roughness: 0.6 });
    const coverFace = new MeshStandardMaterial({
      map: bookCover(p.id, d.color, CREST_BY_DISCIPLINE[d.id] ?? 'lens', p.tome),
      roughness: 0.55,
      emissive: new Color(d.color),
      emissiveIntensity: 0.06,
    });
    const inside = new MeshStandardMaterial({ color: '#d9c6a0', roughness: 0.9 });
    const pageFace = new MeshBasicMaterial({ map: bookPage(p.id, p.name, p.tagline), toneMapped: false });
    const paper = new MeshStandardMaterial({ color: '#e8dcbf', roughness: 0.9 });
    return {
      leather,
      coverFace,
      // box faces: +x, -x, +y, -y, +z, -z
      frontCover: [leather, leather, leather, leather, coverFace, inside],
      pages: [paper, paper, paper, paper, pageFace, paper],
      pageFace,
    };
  }, [p, d]);

  // chosen: the book flies to the desk, then its cover swings open
  useEffect(() => {
    const st = anim.current;
    const tl = gsap.timeline();
    const fast = reduced ? 0 : 1;
    if (selected) {
      tl.to(st, { s: 1, duration: 1.1 * fast, ease: 'power3.inOut' }, 0);
      tl.to(st, { open: 1, duration: 1.0 * fast, ease: 'back.out(1.1)' }, 0.85 * fast);
      if (!reduced) tl.add(() => spellBurst(READING.clone().add(new Vector3(0, 0.3, 0.2)), d.color, 0.7), 1.0);
    } else {
      tl.to(st, { open: 0, duration: 0.5 * fast, ease: 'power2.in' }, 0);
      tl.to(st, { s: 0, duration: 1.0 * fast, ease: 'power3.inOut' }, 0.35 * fast);
    }
    return () => {
      tl.kill();
    };
  }, [selected, reduced, d.color]);

  // the others rise out of the way while a book is open on the desk
  useEffect(() => {
    const tw = gsap.to(anim.current, { away: anySelected && !selected ? 1 : 0, duration: reduced ? 0 : 1.2, ease: 'power2.inOut' });
    return () => {
      tw.kill();
    };
  }, [anySelected, selected, reduced]);

  useFrame((s, dt) => {
    const g = root.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    const { s: k, open, away } = anim.current;
    const theta = (index / count) * Math.PI * 2 + t * 0.1;
    const r = OR + away * 2.6;
    const orbit = new Vector3(Math.sin(theta) * r, OY + away * 2.0 + Math.sin(t * 0.8 + index * 2) * 0.12, Math.cos(theta) * r);
    g.position.lerpVectors(orbit, READING, k);
    // covers turn toward the doorway (where the visitor stands) while orbiting, then face the desk's reader
    const facing = Math.atan2(-orbit.x, 8.5 - orbit.z);
    g.rotation.set(-0.32 * k, facing * (1 - k), Math.sin(t * 0.6 + index) * 0.05 * (1 - k));
    if (cover.current) cover.current.rotation.y = -2.55 * open;
    const glow = selected ? 0.25 : hover ? 0.18 : 0.06;
    mats.coverFace.emissiveIntensity += (glow - mats.coverFace.emissiveIntensity) * Math.min(1, dt * 6);
    mats.pageFace.color.setScalar(0.92 + open * 0.16);
  });

  const choose = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    navigate('archives', selected ? null : p.id);
  };

  return (
    <group ref={root}>
      <group
        scale={hover && !selected ? 1.08 : 1}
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
        <mesh geometry={COVER_GEO} material={mats.leather} position={[0, 0, -0.1]} />
        <mesh geometry={PAGES_GEO} material={mats.pages} position={[0.02, 0, 0]} />
        <mesh geometry={SPINE_GEO} material={mats.leather} position={[-BOOK_W / 2, 0, 0]} />
        {/* the front cover hinges at the spine */}
        <group ref={cover} position={[-BOOK_W / 2, 0, 0.1]}>
          <mesh geometry={COVER_GEO} material={mats.frontCover} position={[BOOK_W / 2, 0, 0]} />
        </group>
        <mesh visible={false}>
          <boxGeometry args={[1.3, 1.7, 0.6]} />
        </mesh>
      </group>
      <pointLight color={d.color} intensity={selected ? 1.6 : 2} distance={3.5} decay={1.8} position={[0, 0.4, 1.4]} />
      <Html center position={[0, -BOOK_H / 2 - 0.3, 0.1]} zIndexRange={[10, 0]} className="pointer-events-none">
        <span
          className={`room-tip ${selected ? 'room-tip--on' : ''} ${showLabel && (!anySelected || selected) ? '' : 'room-tip--hidden'}`}
          style={{ borderColor: `${d.color}88` }}
        >
          {p.name}
        </span>
      </Html>
    </group>
  );
}

/* ───────────── the secret study: a bookcase that is really a door ───────────── */

/** the bookcase's width: the chord across one wall section */
const DOOR_W = 2 * R * Math.sin(GAP.seg / 2);

/**
 * One bookcase section is a hidden door. A single book sticks out a little and
 * glows faintly; pulling it (a click) swings the whole case open onto a small
 * study behind the wall. Local frame: x runs along the wall from the hinge,
 * -z points into the room.
 */
function SecretDoor({ m, open }: { m: Mats; open: boolean }) {
  const reduced = useReducedMotion();
  const swing = useRef<Group>(null);
  const pull = useRef<Group>(null);
  const books = useRef<InstancedMesh>(null);
  const state = useRef({ open: 0, pull: 0 });
  const [hover, setHover] = useState(false);
  const geo = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const pullMat = useMemo(
    () => new MeshStandardMaterial({ color: '#1f5a3d', roughness: 0.55, emissive: new Color('#3fbf86'), emissiveIntensity: 0.15 }),
    [],
  );
  const board = useMemo(() => new MeshBasicMaterial({ map: secretBoard() }), []);
  const paper = useMemo(() => new MeshStandardMaterial({ color: '#e8dcbf', roughness: 0.9, side: DoubleSide }), []);
  const hinge = useMemo(() => new Vector3(Math.sin(GAP.a0) * R, 0, Math.cos(GAP.a0) * R), []);

  // the books on the door, laid out like the rest of the shelves
  const layout = useMemo(() => {
    const rand = mulberry32(99);
    const out: { x: number; y: number; z: number; w: number; h: number; d: number; c: Color }[] = [];
    for (let row = 0; row < SHELF_ROWS.length - 1; row++) {
      let x = 0.1;
      while (x < DOOR_W - 0.2) {
        const w = 0.06 + rand() * 0.07;
        const h = 0.62 + rand() * 0.36;
        const d = 0.36 + rand() * 0.14;
        if (!(row === 2 && x > DOOR_W * 0.55 && x < DOOR_W * 0.55 + 0.16)) {
          out.push({ x: x + w / 2, y: SHELF_ROWS[row] + 0.04 + h / 2, z: -(0.16 + d / 2), w: w * 0.92, h, d, c: new Color(SPINE_COLORS[Math.floor(rand() * SPINE_COLORS.length)]).multiplyScalar(0.8 + rand() * 0.5) });
        }
        x += w;
      }
    }
    return out;
  }, []);

  useEffect(() => {
    const mesh = books.current!;
    const dummy = new Object3D();
    layout.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, b.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [layout]);

  // pulled: the book tips out, then the case swings into the room; closed again on leaving
  useEffect(() => {
    const st = state.current;
    const d = reduced ? 0 : 1;
    const tl = gsap.timeline();
    if (open) {
      tl.to(st, { pull: 1, duration: 0.5 * d, ease: 'power2.out' }, 0);
      tl.to(st, { open: 1, duration: 1.8 * d, ease: 'power2.inOut' }, 0.45 * d);
      if (!reduced) {
        tl.add(() => {
          const at = new Vector3(Math.sin(GAP.mid) * (R - 0.4), 0.3, Math.cos(GAP.mid) * (R - 0.4));
          spellBurst(at, '#cbb68a', 1.1);
        }, 0.6);
      }
    } else {
      tl.to(st, { open: 0, duration: 1.4 * d, ease: 'power2.inOut' }, 0);
      tl.to(st, { pull: 0, duration: 0.4 * d, ease: 'power2.in' }, 1.2 * d);
    }
    return () => {
      tl.kill();
    };
  }, [open, reduced]);

  useFrame((s, dt) => {
    const { open: o, pull: p } = state.current;
    if (swing.current) swing.current.rotation.y = 1.25 * o;
    if (pull.current) {
      pull.current.position.z = -0.38 - 0.1 - p * 0.18;
      pull.current.rotation.x = -0.12 - p * 0.35;
    }
    const glow = hover ? 0.7 : 0.12 + (Math.sin(s.clock.elapsedTime * 1.6) * 0.5 + 0.5) * 0.18;
    pullMat.emissiveIntensity += (glow - pullMat.emissiveIntensity) * Math.min(1, dt * 6);
  });

  const toggle = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    navigate('archives', open ? null : SECRET.id);
  };

  const top = SHELF_ROWS[SHELF_ROWS.length - 1];
  return (
    // turned to the section's middle angle: local x then runs along the wall, and -z faces into the room
    <group position={hinge} rotation={[0, GAP.mid, 0]}>
      <group>
        {/* the swinging bookcase */}
        <group ref={swing}>
          <mesh material={m.woodDark} position={[DOOR_W / 2, top / 2 + 0.1, -0.03]}>
            <boxGeometry args={[DOOR_W, top + 0.2, 0.05]} />
          </mesh>
          {SHELF_ROWS.map((y) => (
            <mesh key={y} material={m.wood} position={[DOOR_W / 2, y, -0.31]}>
              <boxGeometry args={[DOOR_W, 0.04, 0.62]} />
            </mesh>
          ))}
          <instancedMesh ref={books} args={[geo, m.leather, layout.length]} raycast={() => null} />
          {/* the odd book out */}
          <group ref={pull} position={[DOOR_W * 0.55 + 0.07, SHELF_ROWS[2] + 0.04, -0.48]}>
            <mesh
              material={pullMat}
              position={[0, 0.44, 0]}
              onClick={toggle}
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
              <boxGeometry args={[0.13, 0.88, 0.48]} />
            </mesh>
            <mesh material={m.gold} position={[0, 0.66, -0.241]}>
              <boxGeometry args={[0.135, 0.04, 0.01]} />
            </mesh>
          </group>
        </group>
        {/* the study behind the wall */}
        <group position={[DOOR_W / 2, 0, 1.55]}>
          <mesh material={m.dome} position={[0, 3, 0]}>
            <boxGeometry args={[DOOR_W + 0.4, 6, 3.1]} />
          </mesh>
          <mesh material={m.woodDark} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[DOOR_W + 0.4, 3.1]} />
          </mesh>
          {/* the note pinned to the back wall */}
          <mesh material={board} position={[0, 2.3, 1.5]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.5, 1.125]} />
          </mesh>
          {/* a little desk with a candle, an open book and a stack of old ones */}
          <mesh material={m.wood} position={[0, 0.8, 0.9]}>
            <boxGeometry args={[1.5, 0.06, 0.7]} />
          </mesh>
          {[-0.65, 0.65].map((x) => (
            <mesh key={x} material={m.woodDark} position={[x, 0.4, 0.9]}>
              <boxGeometry args={[0.06, 0.8, 0.6]} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => (
            <mesh key={i} material={m.leather} position={[0.48, 0.88 + i * 0.09, 0.95]} rotation={[0, i * 0.3, 0]} scale={[0.4, 0.08, 0.3]}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          ))}
          <mesh material={paper} position={[-0.15, 0.84, 0.85]} rotation={[-Math.PI / 2 + 0.15, 0, 0]}>
            <planeGeometry args={[0.6, 0.4]} />
          </mesh>
          <group position={[-0.55, 0.83, 1.0]}>
            <mesh material={m.leather}>
              <cylinderGeometry args={[0.04, 0.045, 0.22, 10]} />
            </mesh>
            <mesh material={m.flame} position={[0, 0.17, 0]}>
              <coneGeometry args={[0.035, 0.1, 8]} />
            </mesh>
          </group>
          <pointLight position={[-0.4, 1.5, 0.6]} color="#ffb070" intensity={open ? 7 : 0} distance={5} decay={1.6} />
        </group>
      </group>
    </group>
  );
}

/** The Restricted Archives: Projects. Each project is a tome circling the reading desk; choose one and it opens. */
export function ArchivesRoom() {
  const m = useArchiveMaterials();
  const item = useWorld((s) => s.route.item);
  const phase = useWorld((s) => s.phase);
  const chosen = bookIndex(item);
  const dust = useMemo(() => new Color('#ffe2b0').multiplyScalar(1.4), []);
  return (
    <group>
      <hemisphereLight args={['#8a6a4a', '#140c08', 0.7]} />
      <pointLight position={[0, 3, 6]} color="#ffb070" intensity={6} distance={10} decay={1.6} />
      <Room m={m} />
      <Shelves m={m} />
      <SecretDoor m={m} open={item === SECRET.id} />
      {projects.map((p, i) => (
        <Tome
          key={p.id}
          index={i}
          count={projects.length}
          selected={i === chosen}
          anySelected={chosen >= 0}
          showLabel={phase === 'place'}
        />
      ))}
      <Sparkles count={80} scale={[R * 1.4, WH, R * 1.4]} position={[0, WH / 2, 0]} size={2.2} speed={0.1} color={dust} opacity={0.55} />
    </group>
  );
}
