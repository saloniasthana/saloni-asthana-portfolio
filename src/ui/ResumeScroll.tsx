import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, ExternalLink, X } from 'lucide-react';
import { profile } from '../data';
import { useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { sfx } from '../audio/sound';

/** The résumé as a scroll that unrolls between two wooden rollers, with download and open buttons. */
export function ResumeScroll() {
  const open = useWorld((s) => s.scrollOpen);
  const setOpen = useWorld((s) => s.setScrollOpen);
  const reduced = useReducedMotion();
  const first = useRef<HTMLAnchorElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    sfx('page');
    const t = window.setTimeout(() => first.current?.focus(), reduced ? 0 : 500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open, reduced, setOpen]);

  const unroll = reduced ? 0 : 0.7;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-night/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="scroll-title" className="relative w-[min(26rem,100%)]">
            <div className="scroll-roller" />
            <motion.div
              className="scroll-paper overflow-hidden"
              initial={{ clipPath: 'inset(0 0 100% 0)' }}
              animate={{ clipPath: 'inset(0 0 0% 0)' }}
              exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: reduced ? 0 : 0.35 } }}
              transition={{ duration: unroll, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="px-7 pb-7 pt-6 text-center">
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.25em] text-[#7a5a3a]">Curriculum Vitae</p>
                <h2 id="scroll-title" className="mt-2 font-display text-2xl font-semibold text-[#3b2412]">
                  {profile.name}
                </h2>
                <p className="mt-1 font-display text-sm italic text-[#6b4524]">{profile.title}</p>
                <div className="mx-auto my-4 h-px w-24 bg-[#8a6a3a]/50" />
                <p className="text-sm leading-relaxed text-[#4a3220]">{profile.tagline}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <a ref={first} className="letter-btn letter-btn--ink" href={profile.resume} download>
                    <Download size={15} aria-hidden="true" /> Download PDF
                  </a>
                  <a className="letter-btn" href={profile.resume} target="_blank" rel="noreferrer">
                    <ExternalLink size={15} aria-hidden="true" /> Open in a new tab
                  </a>
                </div>
              </div>
            </motion.div>
            <motion.div
              className="scroll-roller"
              initial={{ y: reduced ? 0 : -220 }}
              animate={{ y: 0 }}
              transition={{ duration: unroll, ease: [0.2, 0.8, 0.2, 1] }}
            />
            <button
              type="button"
              className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-night text-parchment/80 ring-1 ring-gold/40 hover:text-gold-light"
              onClick={() => setOpen(false)}
              aria-label="Roll up the résumé"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
