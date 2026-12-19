import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { places } from '../data/places';
import { teleport, useWorld } from '../store/useWorld';
import { mulberry32 } from '../lib/random';
import { ease } from '../animations/tokens';
import type { PlaceId } from '../types/content';

const INK = '#3b2a1a';

/** A hand-drawn-looking island outline (seeded, so it never changes). */
function useIslandPath() {
  return useMemo(() => {
    const rnd = mulberry32(17);
    const pts = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const r = 11.9 + (rnd() - 0.5) * 0.9;
      return `${(Math.sin(a) * r).toFixed(2)},${(Math.cos(a) * r).toFixed(2)}`;
    });
    return `M${pts.join(' L')} Z`;
  }, []);
}

/** The Explorer's Map: jump straight to any place. */
export function MapOverlay() {
  const open = useWorld((s) => s.mapOpen);
  const setMapOpen = useWorld((s) => s.setMapOpen);
  const current = useWorld((s) => s.route.place);
  const visited = useWorld((s) => s.visited);
  const mothFound = useWorld((s) => s.mothFound);
  const island = useIslandPath();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeBtn.current?.focus({ preventScroll: true });
  }, [open]);

  const go = (id: PlaceId) => {
    setMapOpen(false);
    teleport(id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 grid place-items-center bg-[#04061a]/60 p-4 backdrop-blur-[3px]"
          onClick={() => setMapOpen(false)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="map-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[560px] rounded-[22px] p-5 shadow-[0_30px_90px_rgb(0_0_0/0.6)] sm:p-7"
            style={{
              color: INK,
              background:
                'radial-gradient(ellipse at 50% 40%, #f3e7c9 0%, #e6d3a8 70%, #cfb57f 100%)',
              boxShadow: 'inset 0 0 60px rgb(120 80 30 / 0.35), 0 30px 90px rgb(0 0 0 / 0.6)',
            }}
            initial={{ opacity: 0, scale: 0.94, rotate: -1.2, y: 10 }}
            animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.45, ease: ease.arcane }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="map-title" className="font-display text-2xl font-bold tracking-wide">
                  The Explorer's Map
                </h2>
                <p className="mt-0.5 text-sm italic opacity-75">
                  Choose a destination. Keys 1–6 work too.
                </p>
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={() => setMapOpen(false)}
                className="icon-btn shrink-0 hover:bg-black/5"
                aria-label="Close the map"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <svg viewBox="-14.5 -14.5 29 29" className="mt-3 w-full select-none" role="group" aria-label="Map of the academy">
              <path d={island} fill="#d8c294" stroke={INK} strokeWidth="0.14" strokeLinejoin="round" />
              <path d={island} fill="none" stroke={INK} strokeWidth="0.05" opacity="0.35" transform="scale(0.94)" />
              {/* paths from the courtyard */}
              {places.map((p) => (
                <line
                  key={p.id}
                  x1="0"
                  y1="-0.9"
                  x2={p.anchor[0]}
                  y2={p.anchor[2]}
                  stroke={INK}
                  strokeWidth="0.09"
                  strokeDasharray="0.35 0.3"
                  opacity="0.55"
                />
              ))}
              <circle cx="0" cy="-0.9" r="1.6" fill="none" stroke={INK} strokeWidth="0.08" opacity="0.6" />
              {/* the keep */}
              <g transform="translate(0 -3.3)" fill={INK} opacity="0.8">
                <path d="M-1.1 0.6 V-0.7 L-0.8 -1.5 L-0.5 -0.7 V-0.2 H0.5 V-0.7 L0.8 -1.5 L1.1 -0.7 V0.6 Z" />
                <path d="M-0.35 -0.2 V-1.3 L0 -2.3 L0.35 -1.3 V-0.2 Z" />
              </g>
              {/* compass */}
              <g transform="translate(11 -11)" stroke={INK} fill={INK}>
                <circle r="1.5" fill="none" strokeWidth="0.07" />
                <path d="M0 -1.9 L0.35 0 L0 1.9 L-0.35 0 Z" strokeWidth="0" />
                <text y="-2.25" fontSize="0.8" textAnchor="middle" strokeWidth="0" fontFamily="Cinzel Variable, serif">N</text>
              </g>

              {places.map((p, i) => {
                const here = current === p.id;
                const seen = visited.includes(p.id);
                // places at the far (top) edge get their label above the pin
                const above = p.anchor[2] < -6;
                return (
                  <g
                    key={p.id}
                    transform={`translate(${p.anchor[0]} ${p.anchor[2]})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${p.name}: ${p.section}${here ? ' (you are here)' : ''}`}
                    className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[#7a4a10]"
                    onClick={() => go(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        go(p.id);
                      }
                    }}
                  >
                    <circle r="1.15" fill={here ? '#c9a45c' : '#efe2c2'} stroke={INK} strokeWidth="0.12" />
                    {here && <circle r="1.6" fill="none" stroke="#b07d2a" strokeWidth="0.1" strokeDasharray="0.3 0.25" />}
                    <text y="0.38" fontSize="1.05" textAnchor="middle" fontWeight="700" fill={INK} fontFamily="Cinzel Variable, serif">
                      {i + 1}
                    </text>
                    <text y={above ? -2.45 : 2.35} fontSize="1" textAnchor="middle" fontWeight="700" fill={INK} fontFamily="Cinzel Variable, serif">
                      {p.section}
                      {seen ? ' ✓' : ''}
                    </text>
                    <text y={above ? -1.55 : 3.3} fontSize="0.62" textAnchor="middle" fill={INK} opacity="0.75" fontStyle="italic">
                      {p.name}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-1 text-center font-display text-[0.8rem] italic" style={{ color: INK }}>
              {mothFound
                ? '✓ You caught the golden clockwork moth.'
                : 'Somewhere in the academy, a golden clockwork moth is hiding…'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
