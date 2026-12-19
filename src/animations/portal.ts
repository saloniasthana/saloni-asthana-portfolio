import gsap from 'gsap';

/**
 * The portal: a full-screen dissolve with a glowing gold edge, used to teleport
 * (from the map now, and into rooms in later sprints).
 * `PORTAL.progress` and `PORTAL.mode` are shader uniforms read by <Portal>:
 *   mode 0: a dark portal grows from the center until it covers the screen
 *   mode 1: a hole opens from the center to reveal the new view
 */
export const PORTAL = {
  progress: { value: 0 },
  mode: { value: 0 },
};

let current: gsap.core.Timeline | null = null;

/**
 * Covers the screen, runs `onCovered` (swap the scene, move the camera), then reveals.
 * If `hold` is given, the portal stays closed until it resolves, so a room that is
 * still compiling its shaders never pops in half-drawn.
 */
export function playPortal(
  onCovered: () => void,
  onDone: () => void,
  hold?: () => Promise<void>,
): gsap.core.Timeline {
  current?.kill();
  PORTAL.mode.value = 0;
  PORTAL.progress.value = 0;
  const tl = gsap.timeline({ onComplete: () => {
    resetPortal();
    onDone();
  } });
  tl.to(PORTAL.progress, { value: 1, duration: 0.6, ease: 'power2.in' })
    .add(() => {
      onCovered();
      PORTAL.mode.value = 1;
      PORTAL.progress.value = 0;
      if (hold) {
        tl.pause();
        void hold().then(() => {
          if (current === tl) tl.resume();
        });
      }
    }, '+=0.12')
    .to(PORTAL.progress, { value: 1, duration: 0.8, ease: 'power2.out' }, '+=0.05');
  current = tl;
  return tl;
}

/** Stops any portal mid-way and clears the screen. */
export function cancelPortal() {
  current?.kill();
  current = null;
  resetPortal();
}

function resetPortal() {
  PORTAL.mode.value = 0;
  PORTAL.progress.value = 0;
}
