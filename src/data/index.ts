import type { PlaceId } from '../types/content';
import { allProjects } from './projects';
import { experience } from './experience';

export { profile } from './profile';
export { experience } from './experience';
export { projects, allProjects } from './projects';
export { disciplines } from './disciplines';
export { achievements } from './achievements';
export { places, placeById, placeIds, isPlaceId } from './places';

export interface RefTarget {
  label: string;
  place: PlaceId;
  item: string;
}

/** Turns a "usedIn" id (project or experience) into something we can link to. */
export function resolveRef(id: string): RefTarget | null {
  const project = allProjects.find((p) => p.id === id && p.status === 'published');
  if (project) return { label: project.name, place: 'archives', item: project.id };
  const exp = experience.find((e) => e.id === id);
  if (exp) return { label: exp.short, place: 'stairs', item: exp.id };
  return null;
}
