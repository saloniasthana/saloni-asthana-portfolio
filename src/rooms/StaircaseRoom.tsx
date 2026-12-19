import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import {
  BackSide,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  type Group,
  type InstancedMesh,
} from 'three';
import { experience } from '../data';
import { navigate, useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { applyLimits, interruptFlight } from '../camera/CameraDirector';
import { flyTo } from '../animations/flights';
import { spellBurst } from '../world/Bursts';
import {
  FLOORS,
  SHAFT_HEIGHT,
  STAIRS,
  floorIndex,
  landingAngle,
  landingCenter,
  stairsViewAt,
} from './rooms';
import { climbHint, flagstones, landingSign, stoneWall, tiled } from './textures';
import { makeVaultMaterial } from './roomShaders';

const { radius: R, floorHeight: FH, flightRadius: FR } = STAIRS;
/** half the landing's width along the wall, as an angle around the shaft */
const LANDING_HALF = 2.3 / STAIRS.landingRadius;
const STEPS = 24;
/** a flight that has not "arrived" yet hangs this far round the shaft, and lower */
const SWUNG = { rot: 0.62, y: -1.4 };

function useStairMaterials() {
  return useMemo(() => {
    const stone = stoneWall();
    return {
      wall: new MeshStandardMaterial({ map: tiled(stone, 12, SHAFT_HEIGHT / 3), roughness: 0.95, side: BackSide }),
      floor: new MeshStandardMaterial({ map: tiled(flagstones(), 4, 4), roughness: 0.7 }),
      step: new MeshStandardMaterial({ color: '#7d7aa3', roughness: 0.8 }),
      stone: new MeshStandardMaterial({ color: '#4d4b70', roughness: 0.85 }),
      stoneLight: new MeshStandardMaterial({ color: '#68668e', roughness: 0.8 }),
      gold: new MeshStandardMaterial({ color: '#c9a45c', metalness: 0.7, roughness: 0.35 }),
      wood: new MeshStandardMaterial({ color: '#3a2516', roughness: 0.8 }),
      iron: new MeshStandardMaterial({ color: '#26243a', metalness: 0.5, roughness: 0.5 }),
      dark: new MeshBasicMaterial({ color: '#05040a' }),
      flame: new MeshBasicMaterial({ color: new Color(4.4, 2.2, 0.7), toneMapped: false }),
      slit: new MeshBasicMaterial({ color: new Color('#8fb0ff').multiplyScalar(1.5), toneMapped: false }),
      vault: makeVaultMaterial([40, 40]),
    };
  }, []);
}
type Mats = ReturnType<typeof useStairMaterials>;

const STEP_GEO = new BoxGeometry(0.62, 0.34, 2.0);
const POST_GEO = new CylinderGeometry(0.035, 0.035, 0.95, 6);

/* ───────────── the shaft ───────────── */

function Shaft({ m }: { m: Mats }) {
  return (
    <group>
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 48]} />
      </mesh>
      <mesh material={m.wall} position={[0, SHAFT_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[R, R, SHAFT_HEIGHT, 48, 1, true]} />
      </mesh>
      {/* a starry ceiling far overhead */}
      <mesh material={m.vault} position={[0, SHAFT_HEIGHT, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 48]} />
      </mesh>
      <mesh material={m.stone} position={[0, SHAFT_HEIGHT - 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.2, 0.25, 6, 48]} />
      </mesh>
      {/* tall moonlit window slits between the landings */}
      {Array.from({ length: FLOORS }, (_, k) => {
        const a = landingAngle(k) + STAIRS.turn / 2;
        const y = k * FH + 3.4;
        return (
          <group key={k} position={[Math.sin(a) * (R - 0.04), y, Math.cos(a) * (R - 0.04)]} rotation={[0, a + Math.PI, 0]}>
            <mesh material={m.slit}>
              <planeGeometry args={[0.5, 2.6]} />
            </mesh>
            <mesh material={m.stoneLight} position={[0, 0, -0.02]}>
              <planeGeometry args={[0.8, 2.9]} />
            </mesh>
          </group>
        );
      })}
      {/* stone string-courses marking each storey */}
      {Array.from({ length: FLOORS }, (_, k) => (
        <mesh key={k} material={m.stone} position={[0, k * FH - 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R - 0.1, 0.14, 4, 48]} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── the climb arrows above each sign ───────────── */

/** One chevron "^", a little wider than tall. */
const CHEVRON_GEO = (() => {
  const sh = new Shape();
  sh.moveTo(-0.36, -0.1);
  sh.lineTo(0, 0.22);
  sh.lineTo(0.36, -0.1);
  sh.lineTo(0.26, -0.2);
  sh.lineTo(0, 0.03);
  sh.lineTo(-0.26, -0.2);
  sh.closePath();
  return new ShapeGeometry(sh);
})();

const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Three gold chevrons that ripple upward (downward on the top floor), with a short line
 * beneath: the hint that the staircase is climbed by scrolling or swiping.
 */
function ClimbArrows({ up }: { up: boolean }) {
  const reduced = useReducedMotion();
  const group = useRef<Group>(null);
  const mats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new MeshBasicMaterial({
            color: new Color('#ffcf73').multiplyScalar(2.2),
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [],
  );
  const text = up ? (touch ? 'Swipe up to climb' : 'Scroll up to climb') : touch ? 'Swipe down to go back' : 'Scroll down to go back';
  const textMat = useMemo(
    () => new MeshBasicMaterial({ map: climbHint(text), transparent: true, depthWrite: false, toneMapped: false }),
    [text],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    mats.forEach((mat, i) => {
      // a wave that travels in the direction to go: bottom chevron first when climbing
      const wave = Math.max(0, Math.sin(t * 3.2 - i * 0.9));
      mat.opacity = reduced ? 0.85 : 0.25 + wave * 0.75;
    });
    if (group.current && !reduced) group.current.position.y = 4.95 + Math.sin(t * 2) * 0.06 * (up ? 1 : -1);
  });

  return (
    <>
      <mesh material={textMat} position={[0, 4.22, -1.2]} raycast={() => null}>
        <planeGeometry args={[2.6, 0.39]} />
      </mesh>
      <group ref={group} position={[0, 4.95, -1.2]} rotation={[0, 0, up ? 0 : Math.PI]}>
        {mats.map((mat, i) => (
          <mesh key={i} geometry={CHEVRON_GEO} material={mat} position={[0, (i - 1) * 0.3, 0]} raycast={() => null} />
        ))}
      </group>
    </>
  );
}

/* ───────────── a landing: platform, doorway, sign and lantern ───────────── */

function Landing({ k, m, current }: { k: number; m: Mats; current: boolean }) {
  const e = experience[k];
  const sign = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const signMat = useMemo(
    () => new MeshBasicMaterial({ map: landingSign(e.id, e.floor, e.short, e.role, e.period) }),
    [e],
  );
  const pos = landingCenter(k);
  const a = landingAngle(k);
  const ground = k === 0;

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    if (sign.current) sign.current.rotation.x = Math.sin(t * 0.9 + k * 1.7) * 0.04;
    const target = current || hover ? 1.25 : 0.85;
    const c = signMat.color.r + (target - signMat.color.r) * Math.min(1, dt * 6);
    signMat.color.setScalar(c);
  });

  const climb = (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6) return;
    ev.stopPropagation();
    navigate('stairs', current ? null : e.id);
  };

  return (
    // local +z points at the shaft's axis
    <group position={pos} rotation={[0, a + Math.PI, 0]}>
      {/* the platform, carried on corbels below (the ground floor gets a low dais) */}
      <mesh material={m.stoneLight} position={[0, ground ? 0.12 : -0.2, -0.05]}>
        <boxGeometry args={[4.6, ground ? 0.24 : 0.4, 3.3]} />
      </mesh>
      {!ground &&
        [-1.6, 0, 1.6].map((x) => (
          <mesh key={x} material={m.stone} position={[x, -1.0, -1.2]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.45, 1.5, 0.6]} />
          </mesh>
        ))}
      {/* balustrade along the open edge */}
      {!ground && (
        <group position={[0, 0, 1.5]}>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} geometry={POST_GEO} material={m.gold} position={[-2.1 + i * 0.525, 0.47, 0]} />
          ))}
          <mesh material={m.gold} position={[0, 0.96, 0]}>
            <boxGeometry args={[4.4, 0.06, 0.08]} />
          </mesh>
        </group>
      )}
      {/* an arched doorway in the wall behind */}
      <group position={[0, ground ? 0.24 : 0, -1.5]}>
        <mesh material={m.dark} position={[0, 1.2, 0]}>
          <planeGeometry args={[1.5, 2.4]} />
        </mesh>
        <mesh material={m.dark} position={[0, 2.4, 0]}>
          <circleGeometry args={[0.75, 24, 0, Math.PI]} />
        </mesh>
        <mesh material={m.stoneLight} position={[0, 2.4, 0.02]}>
          <torusGeometry args={[0.85, 0.12, 6, 24, Math.PI]} />
        </mesh>
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} material={m.stoneLight} position={[x, 1.2, 0.02]}>
            <boxGeometry args={[0.24, 2.4, 0.2]} />
          </mesh>
        ))}
      </group>
      {/* the sign, hung from a gilded rod above the door */}
      <mesh material={m.iron} position={[0, 3.95, -1.25]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 2.6, 6]} />
      </mesh>
      <group ref={sign} position={[0, 3.95, -1.2]}>
        <mesh
          material={signMat}
          position={[0, -0.78, 0]}
          onClick={climb}
          onPointerOver={(ev) => {
            ev.stopPropagation();
            setHover(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHover(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[2.4, 1.35]} />
        </mesh>
        {[-0.95, 0.95].map((x) => (
          <mesh key={x} material={m.iron} position={[x, -0.05, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.1, 4]} />
          </mesh>
        ))}
      </group>
      {/* a lantern on each side of the door */}
      {[-1.55, 1.55].map((x) => (
        <group key={x} position={[x, 2.1, -1.45]}>
          <mesh material={m.iron}>
            <boxGeometry args={[0.22, 0.34, 0.22]} />
          </mesh>
          <mesh material={m.flame} position={[0, 0.02, 0]}>
            <coneGeometry args={[0.07, 0.2, 6]} />
          </mesh>
        </group>
      ))}
      <ClimbArrows up={k < FLOORS - 1} />
      <pointLight position={[0, 2.6, 0.2]} color="#ffb070" intensity={current ? 16 : 8} distance={7} decay={1.7} />
    </group>
  );
}

/* ───────────── a flight of steps between two landings ───────────── */

/**
 * The flight from landing f up to landing f+1: a helix of steps hugging the wall.
 * Flights above the visitor have not arrived yet: they hang swung round the
 * shaft and drift, then swing into place when the visitor climbs.
 */
function Flight({ f, m, placed }: { f: number; m: Mats; placed: boolean }) {
  const group = useRef<Group>(null);
  const steps = useRef<InstancedMesh>(null);
  const posts = useRef<InstancedMesh>(null);
  const reduced = useReducedMotion();
  const state = useRef(placed ? { rot: 0, y: 0 } : { ...SWUNG });

  const a0 = landingAngle(f) + LANDING_HALF;
  const a1 = landingAngle(f + 1) - LANDING_HALF;
  const y0 = f * FH;

  useEffect(() => {
    const dummy = new Object3D();
    const postM: Matrix4[] = [];
    for (let i = 0; i < STEPS; i++) {
      const u = (i + 0.5) / STEPS;
      const a = a0 + (a1 - a0) * u;
      const top = y0 + ((i + 1) / (STEPS + 1)) * FH;
      dummy.position.set(Math.sin(a) * FR, top - 0.17, Math.cos(a) * FR);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      steps.current!.setMatrixAt(i, dummy.matrix);
      if (i % 3 === 1) {
        const r = FR - 0.92;
        dummy.position.set(Math.sin(a) * r, top + 0.47, Math.cos(a) * r);
        dummy.updateMatrix();
        postM.push(dummy.matrix.clone());
      }
    }
    postM.forEach((mx, i) => posts.current!.setMatrixAt(i, mx));
    steps.current!.instanceMatrix.needsUpdate = true;
    posts.current!.instanceMatrix.needsUpdate = true;
  }, [a0, a1, y0]);

  // swing in (or out) when the visitor's floor changes; flights arrive one after another
  useEffect(() => {
    const to = placed ? { rot: 0, y: 0 } : SWUNG;
    if (reduced) {
      Object.assign(state.current, to);
      return;
    }
    const tl = gsap.timeline({ delay: placed ? 0.15 + f * 0.25 : 0 });
    tl.to(state.current, { ...to, duration: placed ? 1.1 : 0.8, ease: placed ? 'back.out(1.3)' : 'power2.inOut' });
    if (placed) {
      // a puff of dust where the flight meets the landing above
      tl.add(() => {
        const top = landingCenter(f + 1, FR);
        spellBurst(top.setY((f + 1) * FH), '#cbb68a', 0.6);
      }, 0.75);
    }
    return () => {
      tl.kill();
    };
  }, [placed, reduced, f]);

  useFrame((s) => {
    const g = group.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    const away = state.current.rot / SWUNG.rot; // 0 placed … 1 swung out
    g.rotation.y = state.current.rot + Math.sin(t * 0.45 + f) * 0.04 * away;
    g.position.y = state.current.y + Math.sin(t * 0.7 + f * 2) * 0.12 * away;
  });

  return (
    <group ref={group}>
      <instancedMesh ref={steps} args={[STEP_GEO, m.step, STEPS]} frustumCulled={false} raycast={() => null} />
      <instancedMesh ref={posts} args={[POST_GEO, m.gold, Math.ceil(STEPS / 3)]} frustumCulled={false} raycast={() => null} />
    </group>
  );
}

/**
 * Climbing by hand: the mouse wheel, or dragging up and down (mouse or finger), moves the
 * camera smoothly up or down the spiral. When the visitor lets go it settles on the nearest
 * landing, and that job opens in the panel. Arrow keys and the panel's buttons still work.
 */
function Climb({ onReach }: { onReach: (floor: number) => void }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera) as import('three').PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const portrait = width / height < 0.8;
  const item = useWorld((s) => s.route.item);

  const st = useRef({ p: 0, goal: 0, active: false, last: 0, dir: 0, reach: -1 });
  const top = FLOORS - 1;

  // follow the route when something else (keys, buttons) picks a floor
  useEffect(() => {
    const s = st.current;
    if (s.active) return;
    const k = Math.max(0, floorIndex(item));
    s.p = s.goal = k;
  }, [item]);

  useEffect(() => {
    const el = gl.domElement;
    const s = st.current;
    const ready = () => {
      const w = useWorld.getState();
      return w.room === 'stairs' && w.phase === 'place';
    };
    const nudge = (floors: number) => {
      if (!ready()) return;
      if (!s.active) {
        interruptFlight();
        s.active = true;
        if (controls) controls.enabled = false;
      }
      s.goal = Math.min(top, Math.max(0, s.goal + floors));
      s.last = performance.now();
      if (floors !== 0) s.dir = Math.sign(floors);
    };

    const onWheel = (e: WheelEvent) => {
      if (!ready()) return;
      e.preventDefault();
      // wheel up climbs up, like the ↑ key; one notch is about a fifth of a floor
      const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      nudge(-px / 500);
    };

    let lastY: number | null = null;
    const onDown = (e: PointerEvent) => {
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (lastY === null || !(e.buttons & 1 || e.pointerType === 'touch')) return;
      const dy = e.clientY - lastY;
      lastY = e.clientY;
      // drag up to climb up; a full screen height is about two floors
      if (dy !== 0) nudge(-dy / (window.innerHeight / 2));
    };
    const onUp = () => {
      lastY = null;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [gl, controls, top]);

  useFrame((_, dt) => {
    const s = st.current;
    if (!s.active || !controls) return;
    // after a short pause in the input (real time, not frames), head for the nearest landing
    const resting = performance.now() - s.last > 280;
    // settle on the next landing in the direction the visitor was going, so even one wheel notch climbs a floor
    if (resting) s.goal = s.dir > 0 ? Math.ceil(s.goal - 0.001) : Math.floor(s.goal + 0.001);
    s.p += (s.goal - s.p) * Math.min(1, Math.min(dt, 0.1) * 5);

    // the flight ahead swings into place as the visitor heads for it
    const reach = Math.min(top, Math.ceil(s.p - 0.02));
    if (reach !== s.reach) {
      s.reach = reach;
      onReach(reach);
    }

    const view = stairsViewAt(s.p, portrait);
    camera.position.copy(view.shot.pos);
    controls.target.copy(view.shot.target);
    camera.lookAt(controls.target);

    if (resting && Math.abs(s.goal - s.p) < 0.004) {
      const k = s.goal;
      s.p = k;
      s.active = false;
      const id = experience[k].id;
      if (useWorld.getState().route.item !== id) {
        // the director glides the last millimetre and reopens the controls
        navigate('stairs', id);
      } else {
        flyTo(camera, controls.target, stairsViewAt(k, portrait).shot, 0, () => {});
        applyLimits(controls, stairsViewAt(k, portrait).limits);
        controls.enabled = true;
        controls.update();
      }
    }
  });

  return null;
}

/** The Moving Staircase: Experience. One landing per step of the journey, joined by flights that swing into place. */
export function StaircaseRoom() {
  const m = useStairMaterials();
  const item = useWorld((s) => s.route.item);
  const k = floorIndex(item);
  // how far up the flights reach: to the visitor's landing, or the one they are climbing toward
  const [climbReach, setClimbReach] = useState<number | null>(null);
  useEffect(() => setClimbReach(null), [item]);
  const reach = Math.max(climbReach ?? -1, k);
  const dust = useMemo(() => new Color('#ffd9a0').multiplyScalar(1.5), []);
  return (
    <group>
      <hemisphereLight args={['#8088d6', '#2a2040', 1.4]} />
      <pointLight position={[0, SHAFT_HEIGHT - 2, 0]} color="#b9c8ff" intensity={20} distance={SHAFT_HEIGHT} decay={1.2} />
      <pointLight position={[0, 2.5, 0]} color="#ffb070" intensity={8} distance={10} decay={1.6} />
      <Shaft m={m} />
      {experience.map((e, i) => (
        <Landing key={e.id} k={i} m={m} current={i === k} />
      ))}
      {Array.from({ length: FLOORS - 1 }, (_, f) => (
        <Flight key={f} f={f} m={m} placed={f < reach} />
      ))}
      <Climb onReach={setClimbReach} />
      <Sparkles
        count={90}
        scale={[9, SHAFT_HEIGHT, 9]}
        position={[0, SHAFT_HEIGHT / 2, 0]}
        size={2.4}
        speed={0.12}
        color={dust}
        opacity={0.6}
      />
    </group>
  );
}
