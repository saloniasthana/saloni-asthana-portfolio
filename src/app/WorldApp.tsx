import { lazy, Suspense, useEffect } from 'react';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import { useWorld } from '../store/useWorld';
import { placeById } from '../data/places';
import { Intro } from '../ui/Intro';
import { Hud } from '../ui/Hud';
import { PlaceBar } from '../ui/PlaceBar';
import { Panel } from '../ui/Panel';
import { MapOverlay } from '../ui/MapOverlay';
import { WandCursor } from '../ui/WandCursor';
import { DeepLinkLoader } from '../ui/Loader';
import { ResumeScroll } from '../ui/ResumeScroll';
import { TourBar } from '../ui/Tour';
import { Toast } from '../ui/Toast';
import { MothNote } from '../ui/MothNote';
import { useSpells } from '../hooks/useSpells';
import { useSoundDirector } from '../audio/useSoundDirector';

// three.js + the world load as a separate chunk while the arrival screen plays
const WorldCanvas = lazy(() => import('../world/WorldCanvas'));

function Announcer() {
  const phase = useWorld((s) => s.phase);
  const place = useWorld((s) => s.route.place);
  const text =
    phase === 'place' && place
      ? `Arrived at ${placeById[place].name}: ${placeById[place].section}.`
      : phase === 'world'
        ? 'Overlooking the academy. Choose a place to visit.'
        : '';
  return (
    <p className="sr-only" aria-live="polite">
      {text}
    </p>
  );
}

export function WorldApp() {
  useKeyboardNav();
  useSpells();
  useSoundDirector();
  const place = useWorld((s) => s.route.place);

  useEffect(() => {
    document.title = place
      ? `${placeById[place].section} · Saloni Asthana`
      : 'Saloni Asthana · Software Engineer';
  }, [place]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <a
        href="#/plain"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 btn btn-gold"
      >
        Skip to the plain version
      </a>
      <Suspense fallback={null}>
        <WorldCanvas />
      </Suspense>
      <Hud />
      <PlaceBar />
      <Panel />
      <TourBar />
      <MapOverlay />
      <ResumeScroll />
      <MothNote />
      <Toast />
      <Intro />
      <Announcer />
      <WandCursor />
      <DeepLinkLoader />
    </div>
  );
}
