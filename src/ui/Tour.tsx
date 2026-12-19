import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { placeById, placeIds } from '../data/places';
import { navigate, useWorld } from '../store/useWorld';

/** How long the tour lingers at each place once it has arrived. */
const STAY_MS = 15000;

/** The stop the tour is travelling to; until it arrives, the visitor's old place is not "followed". */
let heading: string | null = null;

function travel(i: number) {
  const { route, setTour } = useWorld.getState();
  setTour(i);
  if (route.place !== placeIds[i] || route.item) {
    heading = placeIds[i];
    navigate(placeIds[i]);
  }
}

export function startTour() {
  useWorld.getState().setMapOpen(false);
  travel(0);
}

function endTour(message?: string) {
  heading = null;
  const { setTour, showToast } = useWorld.getState();
  setTour(null);
  if (message) showToast(message);
}

function goToStop(i: number) {
  if (i >= placeIds.length) {
    endTour('That’s the whole academy. Wander wherever you like!');
    navigate(null);
    return;
  }
  travel(Math.max(0, i));
}

/**
 * The guided tour: visits the six places in order, lingering at each. It
 * follows the visitor if they jump elsewhere, pauses while they read or click
 * in a panel, and ends when they leave for the overview.
 */
export function TourBar() {
  const tour = useWorld((s) => s.tour);
  const paused = useWorld((s) => s.tourPaused);
  const setPaused = useWorld((s) => s.setTourPaused);
  const place = useWorld((s) => s.route.place);
  const mode = useWorld((s) => s.route.mode);
  const phase = useWorld((s) => s.phase);
  const [elapsed, setElapsed] = useState(0);
  const [stopShown, setStopShown] = useState(tour);

  // a new stop starts its clock from zero (adjusting state while rendering, as React suggests)
  if (stopShown !== tour) {
    setStopShown(tour);
    setElapsed(0);
  }

  // follow the visitor: jumping to another place moves the tour there; leaving ends it
  useEffect(() => {
    if (tour === null) return;
    if (heading) {
      if (place !== heading) return; // still on the way
      heading = null;
    }
    if (mode === 'plain' || place === null) {
      endTour();
      return;
    }
    const i = placeIds.indexOf(place);
    if (i !== tour) useWorld.getState().setTour(i);
  }, [place, mode, tour]);

  // the clock runs only while arrived, and not paused
  const running = tour !== null && phase === 'place' && !paused && place === placeIds[tour];
  useEffect(() => {
    if (!running) return;
    const started = Date.now() - elapsed;
    const id = window.setInterval(() => {
      const e = Date.now() - started;
      if (e >= STAY_MS) {
        window.clearInterval(id);
        goToStop((useWorld.getState().tour ?? 0) + 1);
      } else {
        setElapsed(e);
      }
    }, 120);
    return () => window.clearInterval(id);
    // elapsed is read once when the clock (re)starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // reading or clicking in the panel pauses the tour
  useEffect(() => {
    if (tour === null) return;
    const hold = (e: Event) => {
      if ((e.target as Element | null)?.closest?.('aside')) useWorld.getState().setTourPaused(true);
    };
    window.addEventListener('pointerdown', hold, true);
    window.addEventListener('wheel', hold, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', hold, true);
      window.removeEventListener('wheel', hold, true);
    };
  }, [tour]);

  const p = tour !== null ? placeById[placeIds[tour]] : null;
  return (
    <AnimatePresence>
      {p && tour !== null && (
        <motion.div
          className="glass fixed inset-x-0 top-[4.4rem] z-30 mx-auto w-[min(30rem,calc(100%-1rem))] overflow-hidden rounded-2xl sm:top-[5.4rem]"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          role="region"
          aria-label="Guided tour"
        >
          <div className="flex items-center gap-2 py-1.5 pl-4 pr-1.5">
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-gold-light/80">
                Guided tour · {tour + 1} of {placeIds.length}
                {paused ? ' · paused' : ''}
              </p>
              <p className="truncate text-sm text-parchment">
                <span className="font-display font-semibold">{p.name}</span>
                <span className="text-parchment/60"> · {p.blurb}</span>
              </p>
            </div>
            <button type="button" className="icon-btn text-parchment/75 hover:text-gold-light disabled:opacity-30" onClick={() => goToStop(tour - 1)} disabled={tour === 0} aria-label="Previous stop">
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn text-parchment/75 hover:text-gold-light" onClick={() => setPaused(!paused)} aria-label={paused ? 'Resume the tour' : 'Pause the tour'}>
              {paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
            </button>
            <button type="button" className="icon-btn text-parchment/75 hover:text-gold-light" onClick={() => goToStop(tour + 1)} aria-label={tour === placeIds.length - 1 ? 'Finish the tour' : 'Next stop'}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn text-parchment/60 hover:text-gold-light" onClick={() => endTour()} aria-label="End the tour">
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="h-0.5 bg-white/10">
            <div className="h-full bg-gold-light/80 transition-[width] duration-150 ease-linear" style={{ width: `${(elapsed / STAY_MS) * 100}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
