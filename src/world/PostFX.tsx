import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Mesh, MeshStandardMaterial } from 'three';

/** Bloom makes every HDR glow (windows, lamps, crystals, moon) shine; a vignette frames the scene. */
export function PostFX({ high }: { high: boolean }) {
  return (
    <EffectComposer multisampling={high ? 4 : 0}>
      <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.2} intensity={1.1} radius={0.75} />
      <Vignette offset={0.28} darkness={0.62} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

/** Lets every solid, lit mesh cast and receive moonlight shadows. Runs once when the world mounts. */
export function ShadowSetup() {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  // a layout effect, so it runs before ReadyGate compiles the shaders with shadows on
  useLayoutEffect(() => {
    scene.traverse((o) => {
      if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    invalidate();
  }, [scene, invalidate]);
  return null;
}
