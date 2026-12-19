import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { placeById, placeIds } from '../data/places';
import { navigate, stepPlace, useWorld } from '../store/useWorld';
import { SECTION_BY_PLACE } from '../sections/Sections';
import { VariantContext } from '../sections/variant';
import { Ornaments } from './icons';
import { PLACE_ICONS } from './PlaceBar';
import { dur, ease } from '../animations/tokens';

/**
 * The content panel for the current place. Docked right on wide screens,
 * a bottom sheet on phones. It opens only once the camera has arrived.
 */
export function Panel() {
  const phase = useWorld((s) => s.phase);
  const place = useWorld((s) => s.route.place);
  const item = useWorld((s) => s.route.item);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const open = phase === 'place' && place !== null;
  const drag = useDragControls();
  const sheet = useSheet();

  // a flick or a long pull down the handle closes the sheet
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) navigate(null);
  };

  useEffect(() => {
    if (!open) return;
    heading.current?.focus({ preventScroll: true });
  }, [open, place]);

  // deep link to an item (e.g. #/archives/quickgpt): bring it into view
  useEffect(() => {
    if (!open || !item) return;
    const t = window.setTimeout(() => {
      document.getElementById(item)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 380);
    return () => window.clearTimeout(t);
  }, [open, item]);

  const p = place ? placeById[place] : null;
  const Section = place ? SECTION_BY_PLACE[place] : null;
  const prev = place ? placeById[stepPlace(place, -1)] : null;
  const next = place ? placeById[stepPlace(place, 1)] : null;
  const Icon = place ? PLACE_ICONS[place] : null;

  return (
    <AnimatePresence mode="wait">
      {open && p && Section && prev && next && Icon && (
        <motion.aside
          key={p.id}
          aria-labelledby="panel-title"
          className="glass fixed inset-x-2 bottom-[4.4rem] z-20 flex max-h-[58dvh] flex-col rounded-[26px] sm:bottom-[5.2rem] min-[900px]:inset-x-auto min-[900px]:bottom-[5.6rem] min-[900px]:right-5 min-[900px]:top-[5.6rem] min-[900px]:max-h-none min-[900px]:w-[min(480px,40vw)]"
          initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: 14, filter: 'blur(6px)', transition: { duration: dur.quick } }}
          transition={{ duration: dur.base, ease: ease.arcane }}
          drag={sheet ? 'y' : false}
          dragListener={false}
          dragControls={drag}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.9 }}
          onDragEnd={onDragEnd}
        >
          <Ornaments />
          {sheet && (
            <div
              className="sheet-handle"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden="true"
              title="Swipe down to close"
            >
              <span />
            </div>
          )}
          <header
            className="flex touch-none items-start justify-between gap-4 border-b border-gold/15 px-6 pb-4 pt-5 min-[900px]:touch-auto"
            onPointerDown={(e) => {
              if (sheet && !(e.target as HTMLElement).closest('button')) drag.start(e);
            }}
          >
            <div className="flex items-start gap-3">
              <span className="mt-1 grid size-9 shrink-0 place-items-center rounded-full border border-gold/45 text-gold-light">
                <Icon size={17} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">
                  Place {String(placeIds.indexOf(p.id) + 1).padStart(2, '0')} · {p.section}
                </p>
                <h2 id="panel-title" ref={heading} tabIndex={-1} className="mt-1 font-display text-xl font-semibold text-gold-light outline-none sm:text-2xl">
                  {p.name}
                </h2>
              </div>
            </div>
            <button
              type="button"
              className="icon-btn shrink-0 text-parchment/70 transition-colors hover:bg-white/5 hover:text-parchment"
              onClick={() => navigate(null)}
              aria-label="Close and return to the academy overview"
              title="Close (Esc)"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div ref={scroller} className="scroll-area flex-1 px-6 py-5">
            <VariantContext.Provider value="panel">
              <Section item={item} />
            </VariantContext.Provider>
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-gold/15 px-3 py-2.5">
            <button type="button" className="btn !border-transparent !bg-transparent text-xs hover:!bg-white/5" onClick={() => navigate(prev.id)}>
              <ChevronLeft size={15} aria-hidden="true" /> {prev.section}
            </button>
            <span className="hidden font-mono text-[0.62rem] uppercase tracking-[0.18em] text-parchment/40 sm:inline">
              ← → to travel
            </span>
            <button type="button" className="btn !border-transparent !bg-transparent text-xs hover:!bg-white/5" onClick={() => navigate(next.id)}>
              {next.section} <ChevronRight size={15} aria-hidden="true" />
            </button>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/** True when the panel is a bottom sheet (phones and narrow tablets). */
function useSheet() {
  const query = '(max-width: 899px)';
  const [sheet, setSheet] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setSheet(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return sheet;
}
