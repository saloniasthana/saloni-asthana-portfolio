import { useEffect } from 'react';
import { parseHash, useWorld } from '../store/useWorld';

/** Keeps the store's route in sync with the URL hash (back/forward buttons work too). */
export function useHashRoute() {
  const setRoute = useWorld((s) => s.setRoute);
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [setRoute]);
}
