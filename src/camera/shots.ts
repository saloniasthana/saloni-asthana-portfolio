import { Vector3 } from 'three';
import type { Place } from '../types/content';

export interface Shot {
  pos: Vector3;
  target: Vector3;
}

const UP = new Vector3(0, 1, 0);

/** Where the camera waits behind the arrival screen: far out in the night sky. */
export const INTRO_SHOT: Shot = {
  pos: new Vector3(6, 26, 82),
  target: new Vector3(0, 3, 0),
};

/** The overview of the whole island. Portrait screens step further back. */
export function worldShot(portrait: boolean): Shot {
  return {
    pos: portrait ? new Vector3(0, 21, 56) : new Vector3(0, 11.5, 31),
    target: new Vector3(0, portrait ? 3.5 : 2.2, 0),
  };
}

/**
 * Framing for a place: the camera stands outside the building, looking back toward
 * the island's centre. With the panel docked on the right (desktop), the shot slides
 * sideways so the building sits in the free left part of the screen; with a bottom
 * sheet (mobile), it tilts so the building sits in the upper part.
 */
export function placeShot(place: Place, layout: 'side' | 'bottom', portrait: boolean): Shot {
  const anchor = new Vector3(...place.anchor);
  const out = new Vector3(anchor.x, 0, anchor.z);
  if (out.lengthSq() < 1e-4) out.set(0, 0, 1);
  out.normalize();

  // a narrow portrait screen sees much less sideways, so step further back
  const dist = place.view.dist * (portrait ? 1.9 : 1);
  const target = anchor.clone().add(new Vector3(0, place.view.targetY, 0));
  const pos = target
    .clone()
    .addScaledVector(out, dist)
    .add(new Vector3(0, place.view.height, 0));

  if (layout === 'side') {
    const forward = target.clone().sub(pos).normalize();
    const right = forward.clone().cross(UP).normalize();
    const k = dist * 0.3;
    pos.addScaledVector(right, k);
    target.addScaledVector(right, k);
  } else {
    const drop = dist * 0.22;
    pos.y -= drop * 0.4;
    target.y -= drop;
  }
  return { pos, target };
}
