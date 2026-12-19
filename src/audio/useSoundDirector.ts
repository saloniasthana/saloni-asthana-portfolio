import { useEffect } from 'react';
import { useWorld } from '../store/useWorld';
import type { PlaceId } from '../types/content';
import { initSound, setMood, sfx, type Sfx } from './sound';

/** The sound a room makes when you choose something inside it. */
const ITEM_SOUND: Partial<Record<PlaceId, Sfx>> = {
  crystals: 'crystal',
  stairs: 'stone',
  archives: 'page',
  achievements: 'chime',
};

/**
 * Listens to the world and plays the matching sounds: a whoosh for flights,
 * a portal shimmer when stepping into or out of a room, a page turn when a
 * panel opens, each room's own sound when something inside it is chosen,
 * and wings when the owl takes a letter. Music softens indoors.
 */
export function useSoundDirector() {
  useEffect(() => {
    initSound();
    return useWorld.subscribe((s, prev) => {
      if (s.phase === 'flying' && prev.phase !== 'flying' && prev.phase !== 'intro') sfx('whoosh');
      if (s.room !== prev.room) {
        setMood(s.room ? 'room' : 'world');
        if (prev.phase !== 'intro' && s.ready) sfx('portal');
      }
      if (s.phase === 'place' && prev.phase !== 'place') sfx('page');
      const p = s.route.place;
      if (p && p === prev.route.place && s.route.item !== prev.route.item && s.room === p && s.route.item) {
        const sound = s.route.item === 'secret' ? 'stone' : ITEM_SOUND[p];
        if (sound) sfx(sound);
      }
      if (s.hovered && s.hovered !== prev.hovered) sfx('chime');
      if (s.owlFlights > prev.owlFlights) window.setTimeout(() => sfx('wings'), 150);
    });
  }, []);
}
