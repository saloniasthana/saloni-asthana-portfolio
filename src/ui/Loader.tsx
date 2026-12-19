import { AnimatePresence, motion } from 'motion/react';
import { useWorld } from '../store/useWorld';
import { ease } from '../animations/tokens';

/** A thin gold bar with what the academy is doing right now, e.g. "Lighting the lanterns". */
export function LoadBar({ className = '' }: { className?: string }) {
  const { progress, label } = useWorld((s) => s.load);
  const pct = Math.round(progress * 100);
  return (
    <div
      className={`w-56 ${className}`}
      role="progressbar"
      aria-label="Loading the academy"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={`${label}, ${pct}%`}
    >
      <div className="h-[3px] overflow-hidden rounded-full bg-parchment/10">
        <motion.div
          className="h-full origin-left rounded-full bg-gradient-to-r from-gold to-gold-light shadow-[0_0_10px_rgb(232_207_142/0.7)]"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.8, ease: ease.arcane }}
        />
      </div>
      <p className="mt-2 flex justify-between font-mono text-[0.68rem] tracking-wide text-parchment/55">
        <span>{label}…</span>
        <span>{pct}%</span>
      </p>
    </div>
  );
}

/** Shown when a visitor opens a link straight to a place, so the intro (and its loader) is skipped. */
export function DeepLinkLoader() {
  const show = useWorld((s) => s.entered && !s.ready);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="deep-loader"
          className="glass fixed left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-2xl px-6 py-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.3 } }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
        >
          <p className="eyebrow mb-3 text-center">Summoning the academy</p>
          <LoadBar />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
