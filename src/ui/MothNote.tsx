import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorld } from '../store/useWorld';

/** The note the clockwork moth carries, shown when it is caught. */
export function MothNote() {
  const open = useWorld((s) => s.mothNote);
  const close = () => useWorld.getState().setMothNote(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="moth-title"
            className="letter w-[min(24rem,100%)] text-center"
            initial={{ scale: 0.6, rotate: -6, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          >
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.25em] text-[#7a5a3a]">A secret, found</p>
            <h2 id="moth-title" className="mt-2 font-display text-xl font-semibold text-[#3b2412]">
              You caught the clockwork moth!
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4a3220]">
              Few visitors ever spot it. Curiosity like yours is the best tool an engineer can carry, so thank you for
              exploring every corner of the academy.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4a3220]">
              There’s more hidden here: one book in the Restricted Archives isn’t quite like the others.
            </p>
            <button ref={btn} type="button" className="letter-btn letter-btn--ink mt-5" onClick={close}>
              Let it fly
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
