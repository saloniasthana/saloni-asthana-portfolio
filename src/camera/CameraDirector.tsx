import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { placeById } from '../data/places';
import { useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { flyTo } from '../animations/flights';
import { cancelPortal, playPortal } from '../animations/portal';
import { afterFrames } from '../animations/frames';
import { spellBurst } from '../world/Bursts';
import { PLACE_COLOR, ringCenter } from '../world/placeFx';
import { dur } from '../animations/tokens';
import { doorShot, isRoom, roomView, WORLD_LIMITS, type Limits } from '../rooms/rooms';
import { INTRO_SHOT, placeShot, worldShot, type Shot } from './shots';

/** Rooms are small, so the camera switches to a wider lens inside them, as an interior photographer would. */
const LENS = { outdoor: 42, room: 56 };
function setLens(camera: PerspectiveCamera, inRoom: boolean) {
  const fov = inRoom ? LENS.room : LENS.outdoor;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

export function applyLimits(controls: OrbitControlsImpl, l: Limits) {
  controls.minDistance = l.minDistance;
  controls.maxDistance = l.maxDistance;
  controls.minPolarAngle = l.minPolarAngle;
  controls.maxPolarAngle = l.maxPolarAngle;
  controls.minAzimuthAngle = l.minAzimuthAngle;
  controls.maxAzimuthAngle = l.maxAzimuthAngle;
}

let stopCurrent: (() => void) | null = null;

/** Lets a hand-driven camera (climbing the stairs) take over from a glide that is still running. */
export function interruptFlight() {
  stopCurrent?.();
}

/**
 * The only thing that moves the camera (apart from climbing the stairs by hand). It reacts to the route:
 * - outdoors: fly to a place (or back to the overview), then open its panel
 * - into a room: glide up to the door, then step through a portal into the room
 * - between rooms, out of a room, or via the map: a portal straight to the destination
 * - within a room (e.g. choosing a crystal): a short glide, the panel stays open
 */
export function CameraDirector() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const place = useWorld((s) => s.route.place);
  const item = useWorld((s) => s.route.item);
  const entered = useWorld((s) => s.entered);
  const setPhase = useWorld((s) => s.setPhase);
  const reduced = useReducedMotion();

  const tween = useRef<gsap.core.Tween | gsap.core.Timeline | null>(null);
  const firstFlight = useRef(true);

  const layout = width >= 900 ? 'side' : 'bottom';
  const portrait = width / height < 0.8;
  // only rooms react to the item (a chosen crystal moves the camera); outdoors it just scrolls the panel
  const roomItem = isRoom(place) ? item : null;

  useEffect(() => {
    if (!controls) return;
    const ctrl = controls;
    let alive = true;
    tween.current?.kill();
    stopCurrent = () => tween.current?.kill();

    if (!entered) {
      camera.position.copy(INTRO_SHOT.pos);
      ctrl.target.copy(INTRO_SHOT.target);
      camera.lookAt(ctrl.target);
      ctrl.enabled = false;
      ctrl.autoRotate = false;
      return;
    }

    const store = useWorld.getState();
    const currentRoom = store.room;
    const destRoom = isRoom(place) ? place : null;
    const byPortal = store.portalNext;
    if (byPortal) useWorld.setState({ portalNext: false });

    // a deep link (e.g. /#/archives) cuts straight to the place on load
    const instant = firstFlight.current && place !== null;
    const fromIntro = firstFlight.current && place === null;
    firstFlight.current = false;

    const view = destRoom ? roomView(destRoom, roomItem, portrait) : null;
    const shot: Shot = view
      ? view.shot
      : place
        ? placeShot(placeById[place], layout, portrait)
        : worldShot(portrait);

    const arrive = () => {
      if (!alive) return;
      if (view) {
        applyLimits(ctrl, view.limits);
        ctrl.enabled = true;
        ctrl.autoRotate = false;
        ctrl.update();
        setPhase('place');
      } else if (place) {
        setPhase('place');
        if (!instant) spellBurst(ringCenter(placeById[place]), PLACE_COLOR[place]);
      } else {
        applyLimits(ctrl, WORLD_LIMITS);
        setPhase('world');
        ctrl.enabled = true;
        ctrl.autoRotate = !reduced;
        ctrl.update();
      }
    };
    const cut = () => flyTo(camera, ctrl.target, shot, 0, () => {});
    // after swapping scenes, keep the portal shut until the new one has really been drawn
    const settle = () => afterFrames(3);
    const enter = () => {
      useWorld.getState().setRoom(destRoom);
      setLens(camera, destRoom !== null);
      cut();
    };

    ctrl.enabled = false;
    ctrl.autoRotate = false;

    if (instant) {
      useWorld.getState().setRoom(destRoom);
      setLens(camera, destRoom !== null);
      setPhase('flying');
      tween.current = flyTo(camera, ctrl.target, shot, 0, arrive);
    } else if (destRoom && destRoom === currentRoom) {
      // moving around inside the same room: the panel stays open
      tween.current = flyTo(camera, ctrl.target, shot, reduced ? 0.3 : 1.2, arrive);
    } else if (destRoom === currentRoom) {
      // outdoors to outdoors: the usual flight, or a portal when the map asked for one
      setPhase('flying');
      if (byPortal && !reduced) {
        tween.current = playPortal(cut, arrive);
      } else {
        const duration = reduced ? 0.35 : fromIntro ? dur.cinematic : dur.flight;
        tween.current = flyTo(camera, ctrl.target, shot, duration, arrive);
      }
    } else if (reduced) {
      // into or out of a room, without motion: a plain cut
      setPhase('flying');
      enter();
      arrive();
    } else if (!currentRoom && destRoom && !byPortal) {
      // walk up to the door, then step through
      setPhase('flying');
      tween.current = flyTo(camera, ctrl.target, doorShot(placeById[destRoom]), dur.flight, () => {
        if (!alive) return;
        tween.current = playPortal(enter, arrive, settle);
      });
    } else {
      // leaving a room, room to room, or the map: straight through a portal
      setPhase('flying');
      tween.current = playPortal(enter, arrive, settle);
    }

    return () => {
      alive = false;
      tween.current?.kill();
      cancelPortal();
    };
  }, [place, roomItem, entered, controls, camera, layout, portrait, reduced, setPhase]);

  return null;
}
