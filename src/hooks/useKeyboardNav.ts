import { useEffect } from 'react';
import { placeIds } from '../data/places';
import { experience } from '../data/experience';
import { navigate, stepPlace, useWorld } from '../store/useWorld';

/**
 * 1–6      jump to a place
 * ← / →    previous / next place
 * Esc      close the map, or return to the island view
 * M        toggle the map
 * ↑ / ↓    on the Moving Staircase, climb or descend a floor
 */
export function useKeyboardNav() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { entered, route, mapOpen, setMapOpen } = useWorld.getState();
      if (!entered) return;

      if (e.key === 'Escape') {
        if (mapOpen) setMapOpen(false);
        else if (route.place) navigate(null);
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        setMapOpen(!mapOpen);
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= placeIds.length) {
        setMapOpen(false);
        navigate(placeIds[n - 1]);
        return;
      }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && route.place === 'stairs' && !mapOpen) {
        if (el?.closest('[data-scroll], .overflow-y-auto')) return; // let a focused panel scroll
        e.preventDefault();
        const k = experience.findIndex((x) => x.id === route.item);
        const next = k < 0 ? (e.key === 'ArrowUp' ? 0 : experience.length - 1) : k + (e.key === 'ArrowUp' ? 1 : -1);
        if (next >= 0 && next < experience.length) navigate('stairs', experience[next].id);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        // let focused sliders/inputs keep their arrows; otherwise travel
        navigate(stepPlace(route.place, e.key === 'ArrowRight' ? 1 : -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
