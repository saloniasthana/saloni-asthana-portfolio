import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Development only: totals draw calls and triangles over every render pass of a frame
 * (bloom and the portal included) and leaves them on window.__stats for the perf checks.
 */
export function DevStats() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    (window as unknown as { __scene: unknown }).__scene = scene;
  }, [scene]);
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  // default priority runs before the composer's render, so this reads the previous whole frame
  useFrame(() => {
    const { calls, triangles } = gl.info.render;
    (window as unknown as { __stats: unknown }).__stats = { calls, triangles };
    gl.info.reset();
  });
  return null;
}
