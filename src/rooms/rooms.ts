import { Vector3 } from 'three';
import type { PlaceId, Place } from '../types/content';
import type { Shot } from '../camera/shots';
import { achievements, disciplines, experience, projects } from '../data';
import { placeFront } from '../world/placeFx';

/**
 * Rooms: places you step inside. The camera walks up to the door, a portal
 * opens, and the island is swapped for the room's interior. Rooms are built
 * around the scene origin; the island is hidden while one is shown.
 */
export const ROOM_IDS = ['hall', 'crystals', 'stairs', 'archives', 'achievements', 'owl'] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export function isRoom(place: PlaceId | null): place is RoomId {
  return place !== null && (ROOM_IDS as readonly string[]).includes(place);
}

/** How far the visitor may look around: OrbitControls limits around the view's target. */
export interface Limits {
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  minAzimuthAngle: number;
  maxAzimuthAngle: number;
}

export const WORLD_LIMITS: Limits = {
  minDistance: 14,
  maxDistance: 64,
  minPolarAngle: 0.45,
  maxPolarAngle: 1.42,
  minAzimuthAngle: -Infinity,
  maxAzimuthAngle: Infinity,
};

export interface RoomView {
  shot: Shot;
  limits: Limits;
}

/* ───────────── The Great Hall ───────────── */

export const HALL = {
  halfWidth: 6,
  front: 8,
  back: -18,
  wallHeight: 7.5,
} as const;

/* ───────────── The Crystal Chamber ───────────── */

export const CHAMBER = {
  radius: 11,
  wallHeight: 6.5,
  ringRadius: 4.6,
  crystalY: 1.85,
} as const;

/** Each discipline's crystal stands on a pedestal around the dais. */
export function crystalAngle(index: number): number {
  // one crystal faces the entrance; the heart crystal shows between the two at the back
  return ((index * 72) * Math.PI) / 180;
}

export function crystalPosition(index: number, y: number = CHAMBER.crystalY): Vector3 {
  const a = crystalAngle(index);
  return new Vector3(Math.sin(a) * CHAMBER.ringRadius, y, Math.cos(a) * CHAMBER.ringRadius);
}

export function disciplineIndex(id: string | null): number {
  return id ? disciplines.findIndex((d) => d.id === id) : -1;
}

/* ───────────── The Moving Staircase ───────────── */

export const STAIRS = {
  radius: 8,
  floorHeight: 6,
  /** landings sit against the wall, this far from the shaft's axis */
  landingRadius: 6.4,
  /** the angle (around the shaft) between one landing and the next */
  turn: 2.6,
  flightRadius: 5.6,
} as const;

/** One landing per experience entry, oldest at the bottom. */
export const FLOORS = experience.length;
export const STAIRS_TOP = (FLOORS - 1) * STAIRS.floorHeight;
export const SHAFT_HEIGHT = STAIRS_TOP + 9;

export function landingAngle(k: number): number {
  return -0.3 + k * STAIRS.turn;
}

export function landingCenter(k: number, radius: number = STAIRS.landingRadius): Vector3 {
  const a = landingAngle(k);
  return new Vector3(Math.sin(a) * radius, k * STAIRS.floorHeight, Math.cos(a) * radius);
}

export function floorIndex(id: string | null): number {
  return id ? experience.findIndex((e) => e.id === id) : -1;
}

/** The azimuth OrbitControls measures for a camera at `pos` looking at `target`. */
function azimuth(pos: Vector3, target: Vector3): number {
  return Math.atan2(pos.x - target.x, pos.z - target.z);
}

/* ───────────── The Restricted Archives ───────────── */

export const ARCHIVES = {
  radius: 10,
  wallHeight: 7.5,
  orbitRadius: 3.6,
  orbitY: 3.3,
  /** where a chosen book floats open, above the reading desk */
  reading: new Vector3(0, 2.45, 1.7),
} as const;

/**
 * The secret study: one bookcase section (out of 24 around the wall) is a
 * hidden door. Pulling its odd book opens it onto a little room behind.
 */
export const SECRET = {
  id: 'secret',
  segments: 24,
  segment: 16,
} as const;

export function secretAngles() {
  const seg = (Math.PI * 2) / SECRET.segments;
  const a0 = SECRET.segment * seg;
  return { seg, a0, a1: a0 + seg, mid: a0 + seg / 2 };
}

export function bookIndex(id: string | null): number {
  return id ? projects.findIndex((p) => p.id === id) : -1;
}

/* ───────────── The Hall of Achievements ───────────── */

export const TROPHY = {
  radius: 10,
  wallHeight: 7,
  /** the glass cases stand on an arc this far from the centre, facing the doorway */
  arc: 4.6,
  spread: 1.15,
  /** height of a floating artefact's centre */
  artefactY: 1.75,
} as const;

export function caseAngle(i: number): number {
  const n = achievements.length;
  return n === 1 ? 0 : -TROPHY.spread + (2 * TROPHY.spread * i) / (n - 1);
}

/** Cases sit on the far side of the hall (toward -z), so all are seen from the door. */
export function casePosition(i: number, y = 0): Vector3 {
  const a = caseAngle(i);
  return new Vector3(Math.sin(a) * TROPHY.arc, y, -Math.cos(a) * TROPHY.arc + 0.8);
}

export function achievementIndex(id: string | null): number {
  return id ? achievements.findIndex((a) => a.id === id) : -1;
}

/* ───────────── The Owl Tower ───────────── */

export const OWLERY = {
  radius: 5,
  wallHeight: 6.5,
  /** half the width of the open arch (toward -z), as an angle */
  archHalf: 0.62,
  perch: new Vector3(1.25, 1.75, -3.1),
  moon: new Vector3(-6, 11, -55),
} as const;

/** Where the camera stands inside a room, and how far it may look around from there. */
export function roomView(room: RoomId, item: string | null, portrait: boolean): RoomView {
  if (room === 'stairs') return stairsView(item, portrait);
  if (room === 'archives') return archivesView(item, portrait);
  if (room === 'achievements') return trophyView(item, portrait);
  if (room === 'owl') return owlView(portrait);
  if (room === 'hall') {
    const back = portrait ? 2.5 : 0;
    return {
      shot: { pos: new Vector3(0, 3.4, 7.2 - back * 0.2), target: new Vector3(0, 3.0, -5 - back) },
      limits: {
        minDistance: 7,
        maxDistance: 12.6 + back,
        minPolarAngle: 1.15,
        maxPolarAngle: 1.68,
        minAzimuthAngle: -0.42,
        maxAzimuthAngle: 0.42,
      },
    };
  }

  const k = disciplineIndex(item);
  if (k >= 0) {
    // close-up on one crystal, seen from just outside its pedestal
    // phones step up and back (and look down) instead of out, so the camera stays inside the walls
    const a = crystalAngle(k);
    const target = crystalPosition(k, CHAMBER.crystalY + 0.25);
    const [out, up] = portrait ? [5.2, 4.6] : [3.31, 1.3];
    const pos = target.clone().add(new Vector3(Math.sin(a) * out, up, Math.cos(a) * out));
    return {
      shot: { pos, target },
      limits: {
        minDistance: portrait ? 4.5 : 2.6,
        maxDistance: portrait ? 7.2 : 4.3,
        minPolarAngle: portrait ? 0.7 : 0.9,
        maxPolarAngle: portrait ? 1.2 : 1.55,
        minAzimuthAngle: a - 0.75,
        maxAzimuthAngle: a + 0.75,
      },
    };
  }

  // from high on the far side of the dais, so all five crystals ring the view
  // the camera may orbit freely but never leaves the walls (radius 11)
  return {
    shot: portrait
      ? { pos: new Vector3(0, 10, 10.2), target: new Vector3(0, 0.6, 0) }
      : { pos: new Vector3(0, 8.0, 9.0), target: new Vector3(0, 1.0, 0) },
    limits: {
      minDistance: portrait ? 6 : 4.5,
      maxDistance: portrait ? 14 : 11.6,
      minPolarAngle: portrait ? 0.6 : 0.7,
      maxPolarAngle: portrait ? 0.86 : 1.12,
      minAzimuthAngle: -Infinity,
      maxAzimuthAngle: Infinity,
    },
  };
}

/** The approach: the camera glides up to the building's door before the portal opens. */
export function doorShot(place: Place): Shot {
  return {
    pos: placeFront(place, place.ring.z + 3.6, 2.1),
    target: placeFront(place, Math.max(0, place.ring.z - 1.2), 1.5),
  };
}

/**
 * The view of the shaft at a (possibly fractional) floor: from across the shaft, level with
 * the landing and a little above it. Climbing moves k smoothly, so the camera spirals upward.
 */
export function stairsViewAt(k: number, portrait: boolean): RoomView {
  const a = landingAngle(k);
  const y = k * STAIRS.floorHeight;
  const target = landingCenter(k).add(new Vector3(0, portrait ? 2.9 : 2.2, 0));
  const across = portrait ? 4.6 : 3.0;
  const pos = new Vector3(-Math.sin(a) * across, y + (portrait ? 5.6 : 3.3), -Math.cos(a) * across);
  const az = azimuth(pos, target);
  const offset = pos.clone().sub(target);
  // the tilt is fixed: dragging up and down climbs instead (see Climb in StaircaseRoom)
  const polar = Math.acos(Math.min(1, Math.max(-1, offset.y / offset.length())));
  return {
    shot: { pos, target },
    limits: {
      minDistance: 6,
      maxDistance: portrait ? 11.5 : 10.5,
      minPolarAngle: polar,
      maxPolarAngle: polar,
      minAzimuthAngle: az - 0.45,
      maxAzimuthAngle: az + 0.45,
    },
  };
}

/** A landing when one is chosen; otherwise the foot of the stairs, ready to climb. */
function stairsView(item: string | null, portrait: boolean): RoomView {
  return stairsViewAt(Math.max(0, floorIndex(item)), portrait);
}

function archivesView(item: string | null, portrait: boolean): RoomView {
  if (item === SECRET.id) {
    // facing the open bookcase, looking into the study behind it
    const { mid } = secretAngles();
    const at = (r: number, y: number) => new Vector3(Math.sin(mid) * r, y, Math.cos(mid) * r);
    const target = at(ARCHIVES.radius + 1.3, 1.8);
    const pos = portrait ? at(3.2, 3.4) : at(5.2, 2.5);
    const az = azimuth(pos, target);
    return {
      shot: { pos, target },
      limits: {
        minDistance: 3.2,
        maxDistance: portrait ? 8.6 : 7,
        minPolarAngle: portrait ? 1.0 : 1.2,
        maxPolarAngle: 1.7,
        minAzimuthAngle: az - 0.5,
        maxAzimuthAngle: az + 0.5,
      },
    };
  }
  if (bookIndex(item) >= 0) {
    const target = ARCHIVES.reading.clone().add(new Vector3(0, 0, -0.1));
    // phones look down over the desk from higher up, so the open book fits above the sheet
    const pos = portrait ? new Vector3(0, 10.2, 6.6) : new Vector3(0, 3.3, 5.1);
    return {
      shot: { pos, target },
      limits: {
        minDistance: portrait ? 6 : 2.6,
        maxDistance: portrait ? 10.4 : 5,
        minPolarAngle: portrait ? 0.4 : 1.1,
        maxPolarAngle: portrait ? 0.95 : 1.7,
        minAzimuthAngle: -0.6,
        maxAzimuthAngle: 0.6,
      },
    };
  }
  return {
    shot: portrait
      ? { pos: new Vector3(0, 6.4, 8.6), target: new Vector3(0, 2.4, 0) }
      : { pos: new Vector3(0, 5.2, 8.5), target: new Vector3(0, 2.4, 0) },
    limits: {
      minDistance: 5,
      maxDistance: portrait ? 9.4 : 9.2,
      minPolarAngle: 0.8,
      maxPolarAngle: 1.5,
      minAzimuthAngle: -Infinity,
      maxAzimuthAngle: Infinity,
    },
  };
}

function trophyView(item: string | null, portrait: boolean): RoomView {
  const k = achievementIndex(item);
  if (k >= 0) {
    // in front of the chosen case, looking a little down into it
    const a = caseAngle(k);
    const target = casePosition(k, TROPHY.artefactY + 0.2);
    const [out, up] = portrait ? [5.8, 2.6] : [4.1, 0.9];
    const pos = target.clone().add(new Vector3(-Math.sin(a) * out, up, Math.cos(a) * out));
    const az = azimuth(pos, target);
    return {
      shot: { pos, target },
      limits: {
        minDistance: portrait ? 4.5 : 2.8,
        maxDistance: portrait ? 7.2 : 5.4,
        minPolarAngle: portrait ? 0.9 : 1.05,
        maxPolarAngle: 1.62,
        minAzimuthAngle: az - 0.65,
        maxAzimuthAngle: az + 0.65,
      },
    };
  }
  return {
    shot: portrait
      ? { pos: new Vector3(0, 6.2, 8.4), target: new Vector3(0, 1.2, -2.2) }
      : { pos: new Vector3(0, 4.0, 7.6), target: new Vector3(0, 1.5, -2.2) },
    limits: {
      minDistance: 6,
      maxDistance: portrait ? 12 : 10.4,
      minPolarAngle: portrait ? 0.85 : 1.0,
      maxPolarAngle: 1.5,
      minAzimuthAngle: -0.75,
      maxAzimuthAngle: 0.75,
    },
  };
}

function owlView(portrait: boolean): RoomView {
  // just inside the tower, looking out of the open arch at the moon, the owl on its perch
  return {
    shot: portrait
      ? { pos: new Vector3(0.4, 3.3, 4.2), target: new Vector3(0.4, 2.6, -2.8) }
      : { pos: new Vector3(-0.6, 2.5, 3.4), target: new Vector3(0.2, 2.3, -3.0) },
    limits: {
      minDistance: 4,
      maxDistance: portrait ? 7.3 : 6.6,
      minPolarAngle: 1.1,
      maxPolarAngle: 1.75,
      minAzimuthAngle: -0.8,
      maxAzimuthAngle: 0.8,
    },
  };
}
