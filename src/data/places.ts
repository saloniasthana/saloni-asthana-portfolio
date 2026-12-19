import type { Place, PlaceId } from '../types/content';

/** The six places of the academy, in navigation order (keys 1–6). */
export const places: Place[] = [
  {
    id: 'hall',
    name: 'The Great Hall',
    section: 'About',
    blurb: 'Who I am',
    anchor: [0, 0, 4.2],
    view: { dist: 15, height: 5.5, targetY: 2.4 },
    labelY: 5.2,
    ring: { z: 4.1, r: 1.15 },
  },
  {
    id: 'crystals',
    name: 'The Crystal Chamber',
    section: 'Skills',
    blurb: 'What I work with',
    anchor: [-6.4, 0, 2.6],
    view: { dist: 12.5, height: 6.5, targetY: 1.2 },
    labelY: 4.2,
    ring: { z: 0, r: 2.55 },
  },
  {
    id: 'stairs',
    name: 'The Moving Staircase',
    section: 'Experience',
    blurb: 'Where I have worked',
    anchor: [-6.2, 0, -4.2],
    view: { dist: 16, height: 4.5, targetY: 4.2 },
    labelY: 9.4,
    ring: { z: 0, r: 2.45 },
  },
  {
    id: 'archives',
    name: 'The Restricted Archives',
    section: 'Projects',
    blurb: 'What I have built',
    anchor: [6.2, 0, -3.8],
    view: { dist: 15, height: 5, targetY: 3 },
    labelY: 7.6,
    ring: { z: 0, r: 2.6 },
  },
  {
    id: 'achievements',
    name: 'The Hall of Achievements',
    section: 'Achievements',
    blurb: 'Milestones & certifications',
    anchor: [6.5, 0, 3],
    view: { dist: 12.5, height: 5.5, targetY: 1.5 },
    labelY: 4.4,
    ring: { z: 0, r: 2.4 },
  },
  {
    id: 'owl',
    name: 'The Owl Tower',
    section: 'Contact',
    blurb: 'Send me a message',
    anchor: [1.6, 0, -8.2],
    view: { dist: 17, height: 3.5, targetY: 5.6 },
    labelY: 11.2,
    ring: { z: 0, r: 1.6 },
  },
];

export const placeById = Object.fromEntries(places.map((p) => [p.id, p])) as Record<PlaceId, Place>;

export const placeIds = places.map((p) => p.id);

export function isPlaceId(v: string): v is PlaceId {
  return (placeIds as string[]).includes(v);
}
