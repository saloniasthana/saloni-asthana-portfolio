import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Instances, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { PCFShadowMap } from 'three';
import { useWorld } from '../store/useWorld';
import { CameraDirector } from '../camera/CameraDirector';
import { INTRO_SHOT } from '../camera/shots';
import { Lights, Sky } from './Sky';
import { Island, Islets } from './Island';
import { Keep } from './buildings';
import { Places } from './Places';
import { G, M } from './materials';
import { LampInstances, LampPostInstances, MerlonInstances } from './instances';
import { Waterfalls } from './Water';
import { Clouds, Fireflies, ShaderClock, ShootingStar } from './Atmosphere';
import { PostFX, ShadowSetup } from './PostFX';
import { HIGH } from './quality';
import { Wisp } from './Wisp';
import { Bursts } from './Bursts';
import { Portal } from './Portal';
import { ReadyGate } from './ReadyGate';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { RoomStage, WorldGroup } from '../rooms/RoomStage';
import { Moth } from './Moth';
import { SpellEffects } from './SpellEffects';
import { DevStats } from './DevStats';

// development-only handles so effects can be frozen and inspected from the console
if (import.meta.env.DEV) {
  void Promise.all([import('../animations/portal'), import('./Bursts'), import('../store/useWorld')]).then(
    ([portal, bursts, store]) => {
      Object.assign(window, { __portal: portal.PORTAL, __burst: bursts.spellBurst, __world: store.useWorld });
    },
  );
}

const MAX_DPR = HIGH ? 1.75 : 1.5;

/** The whole 3D world. Loaded lazily, so the plain page never downloads three.js. */
export default function WorldCanvas() {
  const reduced = useReducedMotion();
  const amount = HIGH ? 1 : 0.55;
  // drop the resolution if the frame rate sags, raise it again when it recovers
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio || 1, MAX_DPR));
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      flat
      shadows={HIGH ? { type: PCFShadowMap } : false}
      camera={{ fov: 42, near: 0.1, far: 600, position: INTRO_SHOT.pos.toArray() }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={() => useWorld.getState().setLoad(0.5, 'Opening the sky')}
      onPointerMissed={() => useWorld.getState().setHovered(null)}
      aria-label="The Arcane Academy: an interactive 3D world. Use the place bar or the map to travel."
    >
      <color attach="background" args={['#0b1026']} />
      <fogExp2 attach="fog" args={['#1b1946', 0.0105]} />
      <ShaderClock />
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, MAX_DPR))}
        onFallback={() => setDpr(1)}
      />
      <Suspense fallback={null}>
        <WorldGroup>
          <Sky />
          <ShootingStar />
          <Lights shadows={HIGH} />
          {/* battlements, lamp posts, lamps and lit windows are each one instanced mesh */}
          <MerlonInstances geometry={G.merlon} material={M.stoneDark} limit={900}>
            <LampPostInstances geometry={G.lampPost} material={M.iron} limit={200}>
              <LampInstances geometry={G.lamp} material={M.lamp} limit={200}>
                <Instances geometry={G.window} material={M.window} limit={900}>
                  <Island />
                  <Keep />
                  <Places />
                </Instances>
              </LampInstances>
            </LampPostInstances>
          </MerlonInstances>
          <Islets />
          <Waterfalls />
          <Clouds count={amount} />
          <Fireflies count={amount} />
          <Wisp />
        </WorldGroup>
        <RoomStage />
        <Moth />
        <SpellEffects />
        {import.meta.env.DEV && <DevStats />}
        <Bursts enabled={!reduced} />
        <Portal />
        {HIGH && <ShadowSetup />}
        <PostFX high={HIGH} />
        <ReadyGate />
      </Suspense>
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.5}
        zoomSpeed={0.6}
        minDistance={14}
        maxDistance={64}
        minPolarAngle={0.45}
        maxPolarAngle={1.42}
        autoRotateSpeed={0.3}
      />
      <CameraDirector />
    </Canvas>
  );
}
