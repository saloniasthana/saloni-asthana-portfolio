import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three';
import { disciplines, profile } from '../data';
import { navigate } from '../store/useWorld';
import { mulberry32 } from '../lib/random';
import { spellBurst } from '../world/Bursts';
import { HALL } from './rooms';
import { banner, CREST_BY_DISCIPLINE, flagstones, stoneWall, tiled } from './textures';
import {
  makeBannerMaterial,
  makeGlassMaterial,
  makeVaultMaterial,
  withCandleMotion,
} from './roomShaders';

const { halfWidth: HW, front: FRONT, back: BACK, wallHeight: WH } = HALL;
const LENGTH = FRONT - BACK;
const MID_Z = (FRONT + BACK) / 2;

const WINDOW_Z = [-14, -9.5, -5, -0.5, 4];
const TABLE_X = [-2.9, 2.9];
const TABLE_FROM = 4;
const TABLE_TO = -13;
const TABLE_LEN = TABLE_FROM - TABLE_TO;
const TABLE_MID = (TABLE_FROM + TABLE_TO) / 2;

/** An arched window outline (metres), bottom-centre at the origin. */
function archShape(w: number, h: number) {
  const s = new Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.absarc(0, h, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return s;
}

/** An end wall with a rounded top that meets the vault. */
function endWallShape() {
  const s = new Shape();
  s.moveTo(-HW, 0);
  s.lineTo(HW, 0);
  s.lineTo(HW, WH);
  s.absarc(0, WH, HW, 0, Math.PI, false);
  s.lineTo(-HW, 0);
  return s;
}

function useHallMaterials() {
  return useMemo(() => {
    const stone = stoneWall();
    const floor = flagstones();
    return {
      wallSide: new MeshStandardMaterial({ map: tiled(stone, LENGTH / 3, WH / 3), roughness: 0.95 }),
      wallEnd: new MeshStandardMaterial({ map: tiled(stone, 1 / 3, 1 / 3), roughness: 0.95 }),
      floor: new MeshStandardMaterial({ map: tiled(floor, HW / 2, LENGTH / 4), roughness: 0.75, metalness: 0.05 }),
      trimStone: new MeshStandardMaterial({ color: '#4c4a6e', roughness: 0.85 }),
      wood: new MeshStandardMaterial({ color: '#3b2618', roughness: 0.7 }),
      woodDark: new MeshStandardMaterial({ color: '#24160d', roughness: 0.8 }),
      carpet: new MeshStandardMaterial({ color: '#4a1430', roughness: 1 }),
      gold: new MeshStandardMaterial({ color: '#c9a45c', metalness: 0.7, roughness: 0.35 }),
      glass: makeGlassMaterial('#7fa6ff', 1.5),
      rose: makeGlassMaterial('#b08cff', 1.8),
      vault: makeVaultMaterial([46, 70]),
      pages: new MeshBasicMaterial({ color: new Color('#fff1cf').multiplyScalar(1.6), toneMapped: false }),
      cover: new MeshStandardMaterial({ color: '#5a1f2e', roughness: 0.6 }),
    };
  }, []);
}

/* ───────────── structure: floor, walls, vault, windows ───────────── */

function Structure({ m }: { m: ReturnType<typeof useHallMaterials> }) {
  const geo = useMemo(() => {
    // shape UVs come out in metres, so the end-wall stone tiles at the same 3 m as the sides
    const endWall = new ShapeGeometry(endWallShape(), 24);
    const window = new ShapeGeometry(archShape(1.5, 3.0), 12);
    return { endWall, window };
  }, []);

  return (
    <group>
      {/* floor and the long carpet runner */}
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID_Z]} receiveShadow>
        <planeGeometry args={[HW * 2, LENGTH]} />
      </mesh>
      <mesh material={m.carpet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, (FRONT - 0.5 + -12.4) / 2]}>
        <planeGeometry args={[1.5, FRONT - 0.5 + 12.4]} />
      </mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} material={m.gold} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, (FRONT - 0.5 + -12.4) / 2]}>
          <planeGeometry args={[0.08, FRONT - 0.5 + 12.4]} />
        </mesh>
      ))}

      {/* long walls with pilasters and a cornice */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh material={m.wallSide} position={[side * HW, WH / 2, MID_Z]} rotation={[0, -side * (Math.PI / 2), 0]}>
            <planeGeometry args={[LENGTH, WH]} />
          </mesh>
          <mesh material={m.trimStone} position={[side * (HW - 0.2), WH - 0.15, MID_Z]}>
            <boxGeometry args={[0.5, 0.3, LENGTH]} />
          </mesh>
          {[-16.25, -11.75, -7.25, -2.75, 1.75, 6.25].map((z) => (
            <mesh key={z} material={m.trimStone} position={[side * (HW - 0.22), WH / 2, z]}>
              <boxGeometry args={[0.45, WH, 0.6]} />
            </mesh>
          ))}
          {WINDOW_Z.map((z) => (
            <group key={z} position={[side * (HW - 0.03), 2.2, z]} rotation={[0, -side * (Math.PI / 2), 0]}>
              <mesh geometry={geo.window} material={m.glass} />
              {/* stone frame */}
              <mesh material={m.trimStone} position={[0, -0.1, 0.05]}>
                <boxGeometry args={[1.9, 0.2, 0.18]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* end walls: the far one carries a rose window above the banners */}
      <mesh geometry={geo.endWall} material={m.wallEnd} position={[0, 0, BACK]} />
      <mesh geometry={geo.endWall} material={m.wallEnd} position={[0, 0, FRONT]} rotation={[0, Math.PI, 0]} />
      <group position={[0, 10.2, BACK + 0.04]}>
        <mesh material={m.rose}>
          <circleGeometry args={[2.1, 40]} />
        </mesh>
        <mesh material={m.trimStone} position={[0, 0, 0.02]}>
          <torusGeometry args={[2.15, 0.14, 8, 48]} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} material={m.trimStone} rotation={[0, 0, (i * Math.PI) / 8]} position={[0, 0, 0.03]}>
            <boxGeometry args={[4.2, 0.07, 0.06]} />
          </mesh>
        ))}
      </group>

      {/* the enchanted ceiling */}
      <mesh material={m.vault} position={[0, WH, MID_Z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[HW, HW, LENGTH, 40, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
    </group>
  );
}

/* ───────────── furniture: long tables, benches, goblets, the high table ───────────── */

function Furniture({ m }: { m: ReturnType<typeof useHallMaterials> }) {
  const goblets = useRef<InstancedMesh>(null);
  const gobletGeo = useMemo(() => new CylinderGeometry(0.06, 0.04, 0.16, 8), []);
  const spots = useMemo(() => {
    const list: [number, number, number][] = [];
    for (const tx of TABLE_X) {
      for (let z = TABLE_FROM - 0.8; z > TABLE_TO + 0.5; z -= 1.15) {
        list.push([tx - 0.45, 0.99, z], [tx + 0.45, 0.99, z - 0.5]);
      }
    }
    return list;
  }, []);
  useLayoutEffect(() => {
    const mtx = new Matrix4();
    spots.forEach((p, i) => goblets.current!.setMatrixAt(i, mtx.makeTranslation(...p)));
    goblets.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);

  return (
    <group>
      {TABLE_X.map((x) => (
        <group key={x} position={[x, 0, TABLE_MID]}>
          <mesh material={m.wood} position={[0, 0.86, 0]}>
            <boxGeometry args={[1.5, 0.12, TABLE_LEN]} />
          </mesh>
          {[-TABLE_LEN / 2 + 0.8, -TABLE_LEN / 6, TABLE_LEN / 6, TABLE_LEN / 2 - 0.8].map((z) => (
            <mesh key={z} material={m.woodDark} position={[0, 0.42, z]}>
              <boxGeometry args={[1.2, 0.8, 0.14]} />
            </mesh>
          ))}
          {[-1.15, 1.15].map((bx) => (
            <group key={bx} position={[bx, 0, 0]}>
              <mesh material={m.wood} position={[0, 0.48, 0]}>
                <boxGeometry args={[0.42, 0.09, TABLE_LEN - 0.4]} />
              </mesh>
              {[-TABLE_LEN / 2 + 1, 0, TABLE_LEN / 2 - 1].map((z) => (
                <mesh key={z} material={m.woodDark} position={[0, 0.22, z]}>
                  <boxGeometry args={[0.34, 0.44, 0.1]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      <instancedMesh ref={goblets} args={[gobletGeo, m.gold, spots.length]} />

      {/* the high table on its dais */}
      <group position={[0, 0, -15.9]}>
        <mesh material={m.trimStone} position={[0, 0.17, 0]}>
          <boxGeometry args={[10.5, 0.34, 3.6]} />
        </mesh>
        <mesh material={m.wood} position={[0, 1.18, 0.2]}>
          <boxGeometry args={[7, 0.12, 1.2]} />
        </mesh>
        <mesh material={m.woodDark} position={[0, 0.76, 0.2]}>
          <boxGeometry args={[6.6, 0.72, 0.9]} />
        </mesh>
        {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => (
          <group key={x} position={[x, 0.34, -0.85]}>
            <mesh material={m.woodDark} position={[0, 0.5, 0]}>
              <boxGeometry args={[0.6, 0.08, 0.55]} />
            </mesh>
            <mesh material={m.wood} position={[0, x === 0 ? 1.35 : 1.05, -0.25]}>
              <boxGeometry args={[0.62, x === 0 ? 1.8 : 1.2, 0.08]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ───────────── 220 floating candles: two instanced meshes, one draw call each ───────────── */

const CANDLES = 220;
const WAX_H = 0.34;

function Candles() {
  const wax = useRef<InstancedMesh>(null);
  const flame = useRef<InstancedMesh>(null);
  const { waxGeo, flameGeo, waxMat, flameMat } = useMemo(() => {
    const waxGeo = new CylinderGeometry(0.045, 0.05, WAX_H, 7);
    const flameGeo = new ConeGeometry(0.038, 0.13, 7);
    flameGeo.translate(0, WAX_H / 2 + 0.07, 0);
    return {
      waxGeo,
      flameGeo,
      waxMat: withCandleMotion(new MeshStandardMaterial({ color: '#efe4c8', emissive: '#4a3a1c', roughness: 0.6 }), false),
      flameMat: withCandleMotion(
        new MeshBasicMaterial({ color: new Color(4.2, 2.5, 0.9), toneMapped: false }),
        true,
        WAX_H / 2 + 0.005,
      ),
    };
  }, []);

  useLayoutEffect(() => {
    const rnd = mulberry32(99);
    const mtx = new Matrix4();
    for (let i = 0; i < CANDLES; i++) {
      // most hover over the long tables, the rest drift through the hall
      const overTable = i < 150;
      const x = overTable ? TABLE_X[i % 2] + (rnd() - 0.5) * 1.8 : (rnd() - 0.5) * (HW * 2 - 1.5);
      // kept well in front of the entrance, so none hang in the camera's face
      const z = overTable ? TABLE_FROM - 0.5 - rnd() * (TABLE_LEN - 0.5) : BACK + 2 + rnd() * (2.5 - BACK - 2);
      const y = overTable ? 3.0 + rnd() * 1.6 : 4.2 + rnd() * 2.6;
      mtx.makeTranslation(x, y, z);
      wax.current!.setMatrixAt(i, mtx);
      flame.current!.setMatrixAt(i, mtx);
    }
    wax.current!.instanceMatrix.needsUpdate = true;
    flame.current!.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <>
      <instancedMesh ref={wax} args={[waxGeo, waxMat, CANDLES]} frustumCulled={false} raycast={() => null} />
      <instancedMesh ref={flame} args={[flameGeo, flameMat, CANDLES]} frustumCulled={false} raycast={() => null} />
    </>
  );
}

/* ───────────── banners: one per discipline; each leads to its crystal ───────────── */

function Banners() {
  const [hover, setHover] = useState<string | null>(null);
  const items = useMemo(
    () =>
      disciplines.map((d, i) => {
        const tex = banner(d.color, CREST_BY_DISCIPLINE[d.id] ?? 'eye');
        return { d, x: (i - (disciplines.length - 1) / 2) * 2.15, mat: makeBannerMaterial(tex, i) };
      }),
    [],
  );
  useFrame(() => {
    for (const it of items) {
      const target = hover === it.d.id ? 0.55 : 0;
      it.mat.uniforms.uGlow.value += (target - it.mat.uniforms.uGlow.value) * 0.15;
    }
  });

  const onClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    spellBurst(e.point, disciplines.find((d) => d.id === id)!.color, 0.4);
    navigate('crystals', id);
  };

  return (
    <group position={[0, 0, BACK + 0.15]}>
      {items.map(({ d, x, mat }) => (
        <group key={d.id} position={[x, 5.25, 0]}>
          {/* the rod */}
          <mesh position={[0, 1.66, 0.05]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 1.55, 8]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh
            material={mat}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(d.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHover((h) => (h === d.id ? null : h));
              document.body.style.cursor = 'auto';
            }}
            onClick={onClick(d.id)}
          >
            <planeGeometry args={[1.4, 3.15, 1, 16]} />
          </mesh>
          <Html center position={[0, -2.15, 0.3]} zIndexRange={[10, 0]} className="pointer-events-none">
            <span className={`room-tip ${hover === d.id ? '' : 'room-tip--hidden'}`}>{d.name} · see the crystal</span>
          </Html>
        </group>
      ))}
    </group>
  );
}

/* ───────────── the floating book: the visitor can take Saloni's résumé from it ───────────── */

function Book({ m }: { m: ReturnType<typeof useHallMaterials> }) {
  const ref = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const base = useMemo(() => new Vector3(0, 2.35, -12.6), []);
  useFrame((s) => {
    const g = ref.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    g.position.set(base.x, base.y + Math.sin(t * 1.2) * 0.08, base.z);
    g.rotation.y = Math.sin(t * 0.4) * 0.25;
    const k = hover ? 1.12 : 1;
    g.scale.lerp(new Vector3(k, k, k), 0.12);
  });
  const open = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    spellBurst(e.point, '#ffd27a', 0.5);
    window.open(profile.resume, '_blank', 'noopener');
  };
  return (
    <>
      {/* the lectern */}
      <group position={[0, 0, -12.6]}>
        <mesh material={m.woodDark} position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.16, 0.26, 1.1, 8]} />
        </mesh>
        <mesh material={m.wood} position={[0, 1.15, 0.05]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.9, 0.06, 0.62]} />
        </mesh>
      </group>
      <group
        ref={ref}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={open}
      >
        {/* two open covers in a shallow V, with glowing pages */}
        {[-1, 1].map((s) => (
          <group key={s} rotation={[0, 0, s * 0.22]}>
            <mesh material={m.cover} position={[s * 0.3, 0, 0]}>
              <boxGeometry args={[0.6, 0.035, 0.8]} />
            </mesh>
            <mesh material={m.pages} position={[s * 0.28, 0.035, 0]}>
              <boxGeometry args={[0.54, 0.04, 0.72]} />
            </mesh>
          </group>
        ))}
        <pointLight color="#ffd08a" intensity={4} distance={4} decay={2} position={[0, 0.4, 0]} />
        <Html center position={[0, 0.65, 0]} zIndexRange={[10, 0]} className="pointer-events-none">
          <span className={`room-tip ${hover ? '' : 'room-tip--hidden'}`}>The Book of Saloni · open the résumé</span>
        </Html>
      </group>
    </>
  );
}

/** The Great Hall: About. Candlelit tables under an enchanted night-sky ceiling. */
export function GreatHallRoom() {
  const m = useHallMaterials();
  return (
    <group>
      <hemisphereLight args={['#6f6cae', '#1c1220', 0.55]} />
      <directionalLight position={[-12, 9, 2]} color="#9fb4ff" intensity={0.55} />
      {[3, -5, -13].map((z) => (
        <pointLight key={z} position={[0, 5, z]} color="#ffb46a" intensity={16} distance={15} decay={1.6} />
      ))}
      <pointLight position={[0, 4, -16.5]} color="#ffc98a" intensity={8} distance={9} decay={1.8} />
      <Structure m={m} />
      <Furniture m={m} />
      <Candles />
      <Banners />
      <Book m={m} />
    </group>
  );
}
