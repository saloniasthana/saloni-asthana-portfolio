import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MeshBasicMaterial, type Mesh } from 'three';
import { places } from '../data/places';
import { navigate, useWorld } from '../store/useWorld';
import { spellBurst } from './Bursts';
import { PLACE_COLOR } from './placeFx';
import { Merge } from './Merge';
import { BUILDINGS } from './buildings';
import { getRuneTexture } from './runeTexture';
import type { Place } from '../types/content';

function setCursor(c: string) {
  document.body.style.cursor = c;
}

function RuneRing({ place }: { place: Place }) {
  const ref = useRef<Mesh>(null);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        map: getRuneTexture(),
        color: '#e8cf8e',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useFrame((state, dt) => {
    const { hovered, route } = useWorld.getState();
    const active = hovered === place.id || route.place === place.id;
    const t = state.clock.elapsedTime;
    const targetOpacity = active ? 0.95 : 0.42 + Math.sin(t * 1.6 + place.anchor[0]) * 0.1;
    material.opacity += (targetOpacity - material.opacity) * Math.min(1, dt * 6);
    if (ref.current) {
      ref.current.rotation.z += dt * (active ? 0.5 : 0.12);
      const s =
        ref.current.scale.x + ((active ? 1.08 : 1) - ref.current.scale.x) * Math.min(1, dt * 6);
      ref.current.scale.setScalar(s);
    }
  });
  return (
    <mesh
      ref={ref}
      material={material}
      position={[0, 0.06, place.ring.z]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[place.ring.r * 2, place.ring.r * 2]} />
    </mesh>
  );
}

function PlaceLabel({ place }: { place: Place }) {
  const show = useWorld((s) => s.phase === 'world');
  const hovered = useWorld((s) => s.hovered === place.id);
  const setHovered = useWorld((s) => s.setHovered);
  if (!show) return null;
  return (
    <Html position={[0, place.labelY, 0]} center zIndexRange={[10, 0]}>
      <button
        type="button"
        className={`place-label ${hovered ? 'is-hovered' : ''}`}
        onClick={() => navigate(place.id)}
        onPointerEnter={() => setHovered(place.id)}
        onPointerLeave={() => setHovered(null)}
      >
        <span className="place-label__name">{place.name}</span>
        <span className="place-label__section">{place.section}</span>
      </button>
    </Html>
  );
}

function PlaceAnchor({ place, children }: { place: Place; children: ReactNode }) {
  const setHovered = useWorld((s) => s.setHovered);
  const facing = Math.atan2(place.anchor[0], place.anchor[2]);

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    // the island is hidden while a room is open, but its meshes still catch rays
    if (useWorld.getState().phase === 'flying' || useWorld.getState().room) return;
    setHovered(place.id);
    setCursor('pointer');
  };
  const onOut = () => {
    if (useWorld.getState().hovered === place.id) setHovered(null);
    setCursor('auto');
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    // ignore the click that ends a drag-to-look
    if (e.delta > 6) return;
    e.stopPropagation();
    if (useWorld.getState().phase === 'flying' || useWorld.getState().room) return;
    spellBurst(e.point, PLACE_COLOR[place.id], 0.45);
    navigate(place.id);
  };

  return (
    <group position={place.anchor}>
      <group
        rotation={[0, facing, 0]}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
      >
        {children}
        <RuneRing place={place} />
      </group>
      <PlaceLabel place={place} />
    </group>
  );
}

export function Places() {
  return (
    <>
      {places.map((p) => {
        const Building = BUILDINGS[p.id];
        return (
          <PlaceAnchor key={p.id} place={p}>
            <Merge>
              <Building />
            </Merge>
          </PlaceAnchor>
        );
      })}
    </>
  );
}
