import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Bird, Castle, Footprints, Gem, Trophy, type LucideIcon } from 'lucide-react';
import { places } from '../data/places';
import { navigate, useWorld } from '../store/useWorld';
import { ease } from '../animations/tokens';
import type { PlaceId } from '../types/content';

export const PLACE_ICONS: Record<PlaceId, LucideIcon> = {
  hall: Castle,
  crystals: Gem,
  stairs: Footprints,
  archives: BookOpen,
  achievements: Trophy,
  owl: Bird,
};

/** The row of places along the bottom: one tap to travel, and "you are here". */
export function PlaceBar() {
  const entered = useWorld((s) => s.entered);
  const current = useWorld((s) => s.route.place);
  const visited = useWorld((s) => s.visited);

  return (
    <AnimatePresence>
      {entered && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-2 sm:bottom-5">
          <motion.nav
            aria-label="Places"
            className="glass pointer-events-auto flex gap-0.5 rounded-full p-1.5"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: ease.arcane }}
          >
            {places.map((p, i) => {
              const Icon = PLACE_ICONS[p.id];
              const here = current === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(here ? null : p.id)}
                  aria-current={here ? 'location' : undefined}
                  title={`${p.name}: ${p.section} (${i + 1})`}
                  className={`relative flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium transition-colors sm:px-3.5 ${
                    here
                      ? 'bg-gold/25 text-gold-light shadow-[inset_0_0_0_1px_rgb(232_207_142/0.5)]'
                      : 'text-parchment/70 hover:bg-white/[0.06] hover:text-parchment'
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span className="hidden min-[1000px]:inline">{p.section}</span>
                  <span className="sr-only min-[1000px]:hidden">{p.section}</span>
                  {visited.includes(p.id) && !here && (
                    <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-gold/80" aria-label="visited" />
                  )}
                </button>
              );
            })}
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
