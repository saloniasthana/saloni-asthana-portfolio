import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorld } from '../store/useWorld';

/** A short message that drifts in at the top of the screen (spells, the tour's end) and fades away. */
export function Toast() {
  const toast = useWorld((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => useWorld.setState({ toast: null }), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[8.6rem] z-40 flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast.id}
            className="glass rounded-full px-5 py-2 font-display text-sm text-gold-light shadow-[0_0_30px_rgb(232_207_142/0.25)]"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
