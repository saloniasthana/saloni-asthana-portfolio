import { useMemo } from 'react';
import { PlaneGeometry } from 'three';
import { FALL_ANGLES, ISLAND_RADIUS, STREAM_START } from './Island';
import { makeWaterMaterial } from './shaders';

const FALL_HEIGHT = 15;

/** A ribbon that pours over the edge, widening and curving outward as it falls. */
function useFallGeometry() {
  return useMemo(() => {
    const g = new PlaneGeometry(1, 1, 1, 48);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i); // -0.5 … 0.5 across
      const v = pos.getY(i) + 0.5; // 1 at the lip … 0 at the bottom
      const t = 1 - v;
      const width = 0.9 * (1 + t * 1.1);
      pos.setXYZ(i, u * width, -t * FALL_HEIGHT, 0.25 + Math.sqrt(t) * 1.4 + t * t * 1.2);
    }
    g.computeVertexNormals();
    return g;
  }, []);
}

/** Streams cross the meadow and spill off the rim as waterfalls into the clouds below. */
export function Waterfalls() {
  const fallGeo = useFallGeometry();
  const fallMat = useMemo(() => makeWaterMaterial({ speed: 1.6, scale: 9, fadeEnd: true }), []);
  const streamMat = useMemo(() => makeWaterMaterial({ speed: 0.6, scale: 5, fadeEnd: false }), []);
  const streamLen = ISLAND_RADIUS - STREAM_START + 0.2;

  return (
    <>
      {FALL_ANGLES.map((a, i) => (
        <group key={i} rotation={[0, a, 0]}>
          {/* stream on the meadow: local +z points outward */}
          <mesh
            material={streamMat}
            position={[0, 0.045, STREAM_START + streamLen / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.75, streamLen]} />
          </mesh>
          {/* the fall itself */}
          <mesh geometry={fallGeo} material={fallMat} position={[0, 0.04, ISLAND_RADIUS - 0.3]} />
        </group>
      ))}
    </>
  );
}
