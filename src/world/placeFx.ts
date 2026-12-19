import { Vector3 } from 'three';
import type { Place, PlaceId } from '../types/content';

/** Each place's magic color: used by its spell burst and the wisp's tint on arrival. */
export const PLACE_COLOR: Record<PlaceId, string> = {
  hall: '#ffd27a',
  crystals: '#5bb8ff',
  stairs: '#3ddc97',
  archives: '#a47cff',
  achievements: '#ffc44d',
  owl: '#ff7eb6',
};

/**
 * A point in front of a place's building, `ahead` units outward from its anchor
 * (buildings face away from the island's center) and `y` units above the ground.
 */
export function placeFront(place: Place, ahead: number, y: number, out = new Vector3()): Vector3 {
  const [x, , z] = place.anchor;
  const len = Math.hypot(x, z) || 1;
  return out.set(x + (x / len) * ahead, y, z + (z / len) * ahead);
}

/** The center of a place's rune ring on the ground. */
export function ringCenter(place: Place, out = new Vector3()): Vector3 {
  return placeFront(place, place.ring.z, 0.15, out);
}
