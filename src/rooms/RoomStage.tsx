import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, FogExp2, type PerspectiveCamera } from 'three';
import { useWorld } from '../store/useWorld';
import { tickFrames } from '../animations/frames';
import { GreatHallRoom } from './GreatHallRoom';
import { CrystalChamberRoom } from './CrystalChamberRoom';
import { StaircaseRoom } from './StaircaseRoom';
import { ArchivesRoom } from './ArchivesRoom';
import { AchievementsRoom } from './AchievementsRoom';
import { OwlTowerRoom } from './OwlTowerRoom';

const ROOM_AIR: Record<string, { background: string; fog: string; density: number }> = {
  hall: { background: '#07060d', fog: '#140d1c', density: 0.022 },
  crystals: { background: '#05060f', fog: '#0c0f24', density: 0.026 },
  stairs: { background: '#05060f', fog: '#0d0f22', density: 0.018 },
  archives: { background: '#080504', fog: '#170e08', density: 0.03 },
  achievements: { background: '#06050e', fog: '#110d22', density: 0.024 },
  owl: { background: '#070a1c', fog: '#0b1030', density: 0.008 },
};

/** The island and everything around it. Hidden (not unmounted) while a room is shown. */
export function WorldGroup({ children }: { children: ReactNode }) {
  const room = useWorld((s) => s.room);
  return <group visible={room === null}>{children}</group>;
}

/** Swaps the scene's sky color and fog for the room's own air, and back again on leaving. */
function RoomAir({ room }: { room: string }) {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const air = ROOM_AIR[room];
    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new Color(air.background);
    scene.fog = new FogExp2(air.fog, air.density);
    return () => {
      scene.background = prevBg;
      scene.fog = prevFog;
    };
  }, [room, scene]);
  return null;
}

/**
 * Inside a room the panel covers part of the screen, so the picture slides
 * into the free part: left of a docked panel, above a bottom sheet. This uses
 * the camera's view offset, so orbiting still turns around the room's centre.
 */
function ViewShift() {
  const shift = useRef({ x: 0, y: 0 });
  useFrame((s) => {
    tickFrames();
    const cam = s.camera as PerspectiveCamera;
    const { room, phase } = useWorld.getState();
    const { width: w, height: h } = s.size;
    const panelOpen = room !== null && phase === 'place';
    const side = w >= 900;
    const tx = panelOpen && side ? Math.min(480, w * 0.4) / 2 : 0;
    const ty = panelOpen && !side ? h * 0.32 : 0;
    const k = 0.08;
    shift.current.x += (tx - shift.current.x) * k;
    shift.current.y += (ty - shift.current.y) * k;
    const { x, y } = shift.current;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      if (cam.view?.enabled) cam.clearViewOffset();
      return;
    }
    cam.setViewOffset(w, h, x, y, w, h);
  });
  return null;
}

/** Renders the room the store says is open (see CameraDirector, which opens it behind the portal). */
export function RoomStage() {
  const room = useWorld((s) => s.room);
  return (
    <>
      <ViewShift />
      {room && <RoomAir room={room} />}
      {room === 'hall' && <GreatHallRoom />}
      {room === 'crystals' && <CrystalChamberRoom />}
      {room === 'stairs' && <StaircaseRoom />}
      {room === 'archives' && <ArchivesRoom />}
      {room === 'achievements' && <AchievementsRoom />}
      {room === 'owl' && <OwlTowerRoom />}
    </>
  );
}
