/** One motion language shared by GSAP, Motion (Framer) and CSS. */
export const dur = { quick: 0.2, base: 0.45, slow: 0.8, flight: 1.7, cinematic: 2.4 } as const;

export const ease = {
  /** soft, settles gently: UI */
  arcane: [0.22, 1, 0.36, 1] as [number, number, number, number],
  arcaneCss: 'cubic-bezier(.22,1,.36,1)',
  /** camera flights */
  flight: 'power2.inOut',
  /** crystals, seals */
  lift: 'back.out(1.4)',
} as const;

export const stagger = 0.06;
