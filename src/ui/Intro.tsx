import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorld } from '../store/useWorld';
import { profile } from '../data';
import { ease } from '../animations/tokens';
import { LoadBar } from './Loader';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 0.9, delay, ease: ease.arcane },
});

/**
 * The arrival: a dark sky, a spark of gold light, then the invitation.
 * Everything is on screen within ~1.5 s; entering starts the camera's glide to the academy.
 */
export function Intro() {
  const entered = useWorld((s) => s.entered);
  const ready = useWorld((s) => s.ready);
  const enter = useWorld((s) => s.enter);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (ready) button.current?.focus({ preventScroll: true });
  }, [ready]);

  return (
    <AnimatePresence>
      {!entered && (
        <motion.div
          key="intro"
          className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center"
          style={{
            background:
              'radial-gradient(ellipse 60% 46% at 50% 50%, rgb(6 8 24 / 0.62), rgb(6 8 24 / 0.28) 70%, rgb(4 6 20 / 0.55) 100%)',
          }}
          exit={{ opacity: 0, transition: { duration: 1.1, ease: ease.arcane } }}
        >
          <div className="intro-spark mb-8 size-3 rounded-full bg-gold-light shadow-[0_0_30px_10px_rgb(232_207_142/0.55),0_0_90px_30px_rgb(201_164_92/0.25)]" />
          <motion.p className="eyebrow" {...rise(0.35)}>
            Saloni Asthana · Portfolio
          </motion.p>
          <motion.h1
            className="mt-4 bg-gradient-to-b from-[#f7e7bd] to-[#c9a45c] bg-clip-text font-display text-3xl font-bold tracking-wide text-transparent sm:text-5xl"
            {...rise(0.55)}
          >
            Software Engineer
          </motion.h1>
          <motion.p className="mt-3 font-display text-base text-gold-light/85 sm:text-lg" {...rise(0.75)}>
            Where magic meets engineering
          </motion.p>
          <motion.p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-parchment/80" {...rise(0.95)}>
            Welcome, Explorer. Every great journey begins with curiosity. Step inside and discover mine.
          </motion.p>
          <motion.div className="mt-9 flex flex-col items-center gap-4" {...rise(1.15)}>
            <button
              ref={button}
              type="button"
              className="btn btn-gold px-7 py-3 text-base disabled:cursor-wait disabled:opacity-70"
              disabled={!ready}
              onClick={enter}
            >
              {ready ? 'Enter the Academy' : 'Summoning the academy…'}
            </button>
            <AnimatePresence>
              {!ready && (
                <motion.div key="bar" exit={{ opacity: 0, height: 0, transition: { duration: 0.5 } }}>
                  <LoadBar />
                </motion.div>
              )}
            </AnimatePresence>
            <a href="#/plain" className="text-xs text-parchment/60 underline decoration-parchment/30 underline-offset-4 hover:text-parchment">
              In a hurry? Read the plain version
            </a>
          </motion.div>
          <motion.p className="absolute bottom-6 text-xs tracking-wide text-parchment/45" {...rise(1.3)}>
            {profile.name} · {profile.title}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
