import { create } from 'zustand';
import type { PlaceId } from '../types/content';
import { isPlaceId, placeIds } from '../data/places';

export interface Route {
  mode: 'world' | 'plain';
  place: PlaceId | null;
  item: string | null;
}

/**
 * intro   → the arrival screen
 * flying  → camera is travelling (UI waits)
 * world   → free look over the island
 * place   → arrived somewhere, its panel is open
 */
export type Phase = 'intro' | 'flying' | 'world' | 'place';

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'plain') return { mode: 'plain', place: null, item: null };
  if (parts[0] && isPlaceId(parts[0])) {
    return { mode: 'world', place: parts[0], item: parts[1] ?? null };
  }
  return { mode: 'world', place: null, item: null };
}

/** All navigation goes through the URL hash, so every place has a shareable link. */
export function navigate(place: PlaceId | null, item?: string | null) {
  window.location.hash = place ? `/${place}${item ? `/${item}` : ''}` : '/';
}

/** Travel by portal: used by the map, where a long flight across the island would feel slow. */
export function teleport(place: PlaceId) {
  if (useWorld.getState().route.place !== place) useWorld.setState({ portalNext: true });
  navigate(place);
}

export function openPlain() {
  window.location.hash = '/plain';
}

export function stepPlace(current: PlaceId | null, dir: 1 | -1): PlaceId {
  if (!current) return dir === 1 ? placeIds[0] : placeIds[placeIds.length - 1];
  const i = placeIds.indexOf(current);
  return placeIds[(i + dir + placeIds.length) % placeIds.length];
}

interface WorldState {
  route: Route;
  /** visitor has passed the arrival screen (deep links skip it) */
  entered: boolean;
  /** the 3D world has loaded */
  ready: boolean;
  phase: Phase;
  hovered: PlaceId | null;
  mapOpen: boolean;
  visited: PlaceId[];
  /** loading progress 0–1 and what the loader says is happening */
  load: { progress: number; label: string };
  /** the next trip goes by portal instead of a flight (set by the map) */
  portalNext: boolean;
  /** the room being shown instead of the island, if any (see rooms/rooms.ts) */
  room: PlaceId | null;
  /** counts letters sent by owl post; the Owl Tower's owl takes off each time it goes up */
  owlFlights: number;
  /* ── surprises (Sprint 6) ── */
  /** where the clockwork moth hides this visit (an index into MOTH_SPOTS), chosen at random on load */
  mothSpot: number;
  /** caught on this or an earlier visit (remembered on this device) */
  mothFound: boolean;
  /** the moth's note is showing */
  mothNote: boolean;
  /** "lumos" lights every room; "nox" puts it out */
  lumos: boolean;
  /** "revelio" shows everything you can click, until this time (ms) */
  revelioUntil: number;
  /** the résumé scroll is unrolled */
  scrollOpen: boolean;
  /** the guided tour's current stop (an index into placeIds), or null when not touring */
  tour: number | null;
  tourPaused: boolean;
  /** a short message at the top of the screen */
  toast: { id: number; text: string } | null;
  catchMoth: () => void;
  setMothNote: (open: boolean) => void;
  setLumos: (on: boolean) => void;
  revelio: () => void;
  setScrollOpen: (open: boolean) => void;
  setTour: (stop: number | null) => void;
  setTourPaused: (paused: boolean) => void;
  showToast: (text: string) => void;
  setRoom: (room: PlaceId | null) => void;
  sendOwl: () => void;
  setLoad: (progress: number, label: string) => void;
  setRoute: (r: Route) => void;
  enter: () => void;
  setReady: () => void;
  setPhase: (p: Phase) => void;
  setHovered: (p: PlaceId | null) => void;
  setMapOpen: (open: boolean) => void;
}

const initialRoute = parseHash(window.location.hash);

const MOTH_KEY = 'arcane.mothFound';
function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function writeFlag(key: string) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* private mode: remembered for this visit only */
  }
}

export const useWorld = create<WorldState>((set, get) => ({
  route: initialRoute,
  entered: initialRoute.place !== null,
  ready: false,
  phase: initialRoute.place ? 'flying' : 'intro',
  hovered: null,
  mapOpen: false,
  visited: [],
  load: { progress: 0.08, label: 'Gathering starlight' },
  portalNext: false,
  room: null,
  owlFlights: 0,
  mothSpot: Math.floor(Math.random() * 8),
  mothFound: readFlag(MOTH_KEY),
  mothNote: false,
  lumos: false,
  revelioUntil: 0,
  scrollOpen: false,
  tour: null,
  tourPaused: false,
  toast: null,
  catchMoth: () => {
    writeFlag(MOTH_KEY);
    set({ mothFound: true, mothNote: true });
  },
  setMothNote: (mothNote) => set({ mothNote }),
  setLumos: (lumos) => set({ lumos }),
  revelio: () => set({ revelioUntil: Date.now() + 9000 }),
  setScrollOpen: (scrollOpen) => set({ scrollOpen }),
  setTour: (tour) => set({ tour, tourPaused: false }),
  setTourPaused: (tourPaused) => set({ tourPaused }),
  showToast: (text) => set((s) => ({ toast: { id: (s.toast?.id ?? 0) + 1, text } })),
  setRoom: (room) => set({ room }),
  sendOwl: () => set((s) => ({ owlFlights: s.owlFlights + 1 })),
  setLoad: (progress, label) => {
    // progress only moves forward
    if (progress > get().load.progress) set({ load: { progress, label } });
  },
  setRoute: (route) => {
    // leaving the plain page for the world shows the arrival screen again
    set({ route, entered: get().entered || route.place !== null });
  },
  enter: () => set({ entered: true }),
  setReady: () => set({ ready: true, load: { progress: 1, label: 'The academy awaits' } }),
  setPhase: (phase) => {
    const place = get().route.place;
    if (phase === 'place' && place && !get().visited.includes(place)) {
      set({ phase, visited: [...get().visited, place] });
    } else {
      set({ phase });
    }
  },
  setHovered: (hovered) => set({ hovered }),
  setMapOpen: (mapOpen) => set({ mapOpen }),
}));
