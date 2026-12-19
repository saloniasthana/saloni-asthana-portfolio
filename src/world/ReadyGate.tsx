import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useWorld } from '../store/useWorld';

/**
 * Reports real loading progress. It mounts last, after the whole scene, then
 * compiles every shader up front (so the first flight never stutters) and
 * only declares the world ready once a few frames have actually been drawn.
 */
export function ReadyGate() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(-1);

  useEffect(() => {
    let alive = true;
    const { setLoad } = useWorld.getState();
    setLoad(0.72, 'Raising the towers');
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        setLoad(0.9, 'Lighting the lanterns');
        frames.current = 0;
      });
    return () => {
      alive = false;
    };
  }, [gl, scene, camera]);

  useFrame(() => {
    if (frames.current < 0) return;
    frames.current += 1;
    if (frames.current === 3 && !useWorld.getState().ready) useWorld.getState().setReady();
  });

  return null;
}
