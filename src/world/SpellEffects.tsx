import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { AmbientLight } from 'three';
import { useWorld } from '../store/useWorld';
import { places } from '../data/places';
import { PLACE_COLOR, ringCenter } from './placeFx';
import { spellBurst } from './Bursts';

/** "lumos": a warm light that fills whatever the visitor is looking at; "nox" fades it out. */
function Lumos() {
  const light = useRef<AmbientLight>(null);
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const target = useWorld.getState().lumos ? 1.6 : 0;
    l.intensity += (target - l.intensity) * Math.min(1, dt * 2.5);
    l.visible = l.intensity > 0.01;
  });
  return <ambientLight ref={light} color="#ffe2b0" intensity={0} />;
}

/** "revelio" out on the island: every place answers with a burst of its color. */
function Revelio() {
  const until = useWorld((s) => s.revelioUntil);
  useEffect(() => {
    if (!until || useWorld.getState().room) return;
    const timers = places.map((p, i) => window.setTimeout(() => spellBurst(ringCenter(p), PLACE_COLOR[p.id], 1.2), i * 140));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [until]);

  // the page gets a "revelio" class while it lasts, so every label glows (see index.css)
  useEffect(() => {
    const left = until - Date.now();
    if (left <= 0) return;
    document.body.classList.add('revelio');
    const t = window.setTimeout(() => document.body.classList.remove('revelio'), left);
    return () => {
      window.clearTimeout(t);
      document.body.classList.remove('revelio');
    };
  }, [until]);
  return null;
}

export function SpellEffects() {
  return (
    <>
      <Lumos />
      <Revelio />
    </>
  );
}
