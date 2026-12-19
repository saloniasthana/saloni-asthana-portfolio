import { AnimatePresence, motion } from 'motion/react';
import { Compass, FileText, Map as MapIcon, ScrollText } from 'lucide-react';
import { navigate, useWorld } from '../store/useWorld';
import { profile } from '../data';
import { CrystalMark } from './icons';
import { ease } from '../animations/tokens';
import { SoundMenu } from './SoundMenu';
import { startTour } from './Tour';

/** Always-visible controls: home, tour, map, résumé, sound, plain version. */
export function Hud() {
  const entered = useWorld((s) => s.entered);
  const mapOpen = useWorld((s) => s.mapOpen);
  const setMapOpen = useWorld((s) => s.setMapOpen);
  const setScrollOpen = useWorld((s) => s.setScrollOpen);
  const touring = useWorld((s) => s.tour !== null);

  return (
    <AnimatePresence>
      {entered && (
        <motion.header
          className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3 sm:p-5"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: ease.arcane }}
        >
          <button
            type="button"
            className="glass pointer-events-auto flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-1.5 sm:pr-5"
            onClick={() => navigate(null)}
            aria-label="Return to the academy overview"
          >
            <CrystalMark size={34} />
            <span className="hidden flex-col text-left leading-tight sm:flex">
              <span className="font-display text-sm font-semibold text-gold-light">{profile.name}</span>
              <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-parchment/60">
                Software Engineer
              </span>
            </span>
          </button>

          <nav className="pointer-events-auto flex items-center gap-1.5 sm:gap-2" aria-label="Quick actions">
            {!touring && (
              <button
                type="button"
                className="glass btn !border-gold/40"
                onClick={startTour}
                title="A guided tour of all six places"
              >
                <Compass size={16} aria-hidden="true" />
                <span className="hidden md:inline">Tour</span>
                <span className="sr-only md:hidden">Take the guided tour</span>
              </button>
            )}
            <button
              type="button"
              className="glass btn !border-gold/40"
              onClick={() => setMapOpen(!mapOpen)}
              aria-expanded={mapOpen}
              aria-haspopup="dialog"
              title="Map (M)"
            >
              <MapIcon size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Map</span>
            </button>
            <button type="button" className="btn btn-gold" onClick={() => setScrollOpen(true)} aria-haspopup="dialog">
              <ScrollText size={16} aria-hidden="true" />
              <span className="hidden min-[440px]:inline">Résumé</span>
              <span className="sr-only min-[440px]:hidden">Résumé</span>
            </button>
            <SoundMenu />
            <a
              className="glass icon-btn text-parchment/80 hover:text-gold-light"
              href="#/plain"
              title="Plain version"
              aria-label="Open the plain version of this portfolio"
            >
              <FileText size={17} aria-hidden="true" />
            </a>
          </nav>
        </motion.header>
      )}
    </AnimatePresence>
  );
}
